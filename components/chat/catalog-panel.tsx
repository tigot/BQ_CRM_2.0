'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Search, Send, Package, ImageIcon, ShoppingBag, Tag, Loader2, Globe, Box } from 'lucide-react'
import { catalog } from '@/lib/api'
import { cn } from '@/lib/utils'

interface CatalogPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSendProduct: (msg: string, imageUrl?: string, mediaType?: 'image' | 'video') => void
}

export function CatalogPanel({ open, onOpenChange, onSendProduct }: CatalogPanelProps) {
  const [search, setSearch] = useState('')
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null)

  useEffect(() => {
    if (open) {
      setLoading(true)
      catalog.list()
        .then(data => setProducts(data))
        .catch(console.error)
        .finally(() => setLoading(false))
    }
  }, [open])

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.description || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.category || '').toLowerCase().includes(search.toLowerCase())
  )

  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))]

  const handleSendProduct = (product: any) => {
    const msgLines = [
      `📦 *${product.name}*`,
      product.description ? `\n${product.description}` : '',
    ]

    if (product.price_weekday || product.price_weekend) {
      msgLines.push(`\n💰 Цены:`)
      if (product.price_weekday) msgLines.push(`  Будни: ${new Intl.NumberFormat('ru-RU').format(product.price_weekday)} ₸`)
      if (product.price_weekend) msgLines.push(`  Выходные: ${new Intl.NumberFormat('ru-RU').format(product.price_weekend)} ₸`)
    }

    if (product.capacity) msgLines.push(`\n👥 Вместимость: до ${product.capacity} чел.`)
    if (product.tour_3d_url) msgLines.push(`\n🏠 3D-тур: ${product.tour_3d_url}`)
    if (product.website_url) msgLines.push(`\n🔗 Подробнее: ${product.website_url}`)

    const msg = msgLines.filter(Boolean).join('\n')

    const apiBase = typeof window !== 'undefined'
      ? `${window.location.protocol}//${window.location.hostname}:8000`
      : ''
    
    // Если есть картинки, отправляем первую
    let imageUrl = undefined
    if (product.images && product.images.length > 0) {
      imageUrl = `${apiBase}/storage/${product.images[0]}`
    }

    onSendProduct(msg, imageUrl, imageUrl ? 'image' : undefined)
    onOpenChange(false)
  }

  const formatPrice = (p1: any, p2: any) => {
    if (!p1 && !p2) return ''
    if (p1 && p2) return `${p1} ₸ - ${p2} ₸`
    return `${p1 || p2} ₸`
  }

  const apiBase = typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.hostname}:8000` : ''
  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-[420px] sm:max-w-[420px] p-0 flex flex-col">
          <SheetHeader className="px-5 pt-5 pb-4 border-b border-border/50">
            <SheetTitle className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4 text-emerald-500" />
              </div>
              Каталог товаров
            </SheetTitle>
            <SheetDescription>
              Выберите товар для отправки клиенту
            </SheetDescription>
          </SheetHeader>

          {/* Поиск */}
          <div className="px-4 py-3 border-b border-border/30">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
              <Input
                placeholder="Поиск по каталогу..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm bg-muted/50"
              />
            </div>
          </div>

          {/* Категории */}
          {categories.length > 0 && (
            <div className="px-4 py-2 flex gap-1.5 flex-wrap border-b border-border/20">
              <Badge
                variant={!search ? 'default' : 'outline'}
                className="cursor-pointer text-[10px] h-5"
                onClick={() => setSearch('')}
              >
                Все
              </Badge>
              {categories.map((cat) => (
                <Badge
                  key={cat}
                  variant={search === cat ? 'default' : 'outline'}
                  className="cursor-pointer text-[10px] h-5"
                  onClick={() => setSearch(search === cat ? '' : cat!)}
                >
                  {cat}
                </Badge>
              ))}
            </div>
          )}

          {/* Список товаров */}
          <ScrollArea className="flex-1">
            <div className="p-3 space-y-2">
              {loading ? (
                <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Package className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  <p className="text-sm font-medium">Товары не найдены</p>
                </div>
              ) : (
                filtered.map((product) => (
                  <div
                    key={product.id}
                    className={cn(
                      'rounded-xl border border-border/40 bg-card overflow-hidden transition-all group hover:border-border hover:shadow-sm mb-2',
                      !product.is_active && 'opacity-50 grayscale'
                    )}
                  >
                    <div className="flex gap-3 p-3">
                      {/* Изображение */}
                      <div className="shrink-0 w-20 h-20 rounded-lg bg-muted overflow-hidden flex items-center justify-center">
                        {product.images && product.images.length > 0 ? (
                          <img
                            src={`${apiBase}/storage/${product.images[0]}`}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-muted-foreground/30" />
                        )}
                      </div>

                      {/* Информация */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-1">
                          <h4 className="font-medium text-sm leading-tight truncate">{product.name}</h4>
                          <Badge
                            variant={product.is_active ? 'default' : 'secondary'}
                            className={cn(
                              'text-[9px] px-1 py-0 h-4 shrink-0 bg-muted text-muted-foreground'
                            )}
                          >
                            {product.is_active ? 'Активен' : 'Отключен'}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                          {product.description}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <span className="font-bold text-sm text-primary">
                            {formatPrice(product.price_weekday, product.price_weekend)}
                          </span>
                          {product.category && (
                            <Badge variant="outline" className="text-[9px] px-1 py-0 h-4">
                              <Tag className="w-2 h-2 mr-0.5" />
                              {product.category}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Действия */}
                    <div className="flex items-center gap-1 px-3 pb-2.5 pt-0">
                      <Button
                        size="sm"
                        className="flex-1 h-8 gap-1.5 text-xs"
                        onClick={() => handleSendProduct(product)}
                      >
                        <Send className="w-3 h-3" />
                        Отправить клиенту
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </>
  )
}
