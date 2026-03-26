'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import {
  Search,
  Plus,
  Send,
  Package,
  ImageIcon,
  Pencil,
  Trash2,
  Check,
  X,
  ShoppingBag,
  Tag,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { CatalogProduct } from '@/lib/types'

interface CatalogPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  products: CatalogProduct[]
  onProductsChange: (products: CatalogProduct[]) => void
  onSendProduct: (product: CatalogProduct) => void
}

export function CatalogPanel({
  open,
  onOpenChange,
  products,
  onProductsChange,
  onSendProduct,
}: CatalogPanelProps) {
  const [search, setSearch] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editingProduct, setEditingProduct] = useState<CatalogProduct | null>(null)
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    currency: '₸',
    imageUrl: '',
    inStock: true,
    category: '',
  })

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase()) ||
      p.category?.toLowerCase().includes(search.toLowerCase())
  )

  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))]

  const resetForm = () => {
    setForm({ name: '', description: '', price: '', currency: '₸', imageUrl: '', inStock: true, category: '' })
    setEditingProduct(null)
  }

  const openAddDialog = () => {
    resetForm()
    setShowAddDialog(true)
  }

  const openEditDialog = (product: CatalogProduct) => {
    setEditingProduct(product)
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      currency: product.currency,
      imageUrl: product.imageUrl || '',
      inStock: product.inStock,
      category: product.category || '',
    })
    setShowAddDialog(true)
  }

  const handleSaveProduct = () => {
    if (!form.name.trim()) return

    const productData: CatalogProduct = {
      id: editingProduct?.id || `prod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: form.name.trim(),
      description: form.description.trim(),
      price: parseFloat(form.price) || 0,
      currency: form.currency || '₸',
      imageUrl: form.imageUrl.trim() || undefined,
      inStock: form.inStock,
      category: form.category.trim() || undefined,
    }

    if (editingProduct) {
      onProductsChange(products.map((p) => (p.id === editingProduct.id ? productData : p)))
    } else {
      onProductsChange([...products, productData])
    }

    setShowAddDialog(false)
    resetForm()
  }

  const handleDeleteProduct = (id: string) => {
    onProductsChange(products.filter((p) => p.id !== id))
    if (selectedProduct?.id === id) setSelectedProduct(null)
  }

  const handleSendProduct = (product: CatalogProduct) => {
    onSendProduct(product)
    onOpenChange(false)
  }

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('ru-RU').format(price) + ' ' + currency
  }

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

          {/* Поиск + Добавить */}
          <div className="px-4 py-3 border-b border-border/30 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
              <Input
                placeholder="Поиск товаров..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm bg-muted/50"
              />
            </div>
            <Button size="sm" variant="outline" onClick={openAddDialog} className="gap-1.5 shrink-0">
              <Plus className="w-3.5 h-3.5" />
              Добавить
            </Button>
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
              {filtered.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Package className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  <p className="text-sm font-medium">Товары не найдены</p>
                  <p className="text-xs mt-1 opacity-60">
                    {products.length === 0 ? 'Добавьте первый товар' : 'Попробуйте другой запрос'}
                  </p>
                </div>
              ) : (
                filtered.map((product) => (
                  <div
                    key={product.id}
                    className={cn(
                      'rounded-xl border border-border/40 bg-card overflow-hidden transition-all group',
                      'hover:border-border hover:shadow-sm',
                      selectedProduct?.id === product.id && 'ring-2 ring-primary/30 border-primary/40'
                    )}
                  >
                    <div className="flex gap-3 p-3">
                      {/* Изображение */}
                      <div className="shrink-0 w-20 h-20 rounded-lg bg-muted overflow-hidden flex items-center justify-center">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none'
                              ;(e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden')
                            }}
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
                            variant={product.inStock ? 'default' : 'secondary'}
                            className={cn(
                              'text-[9px] px-1 py-0 h-4 shrink-0',
                              product.inStock 
                                ? 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20' 
                                : 'bg-muted text-muted-foreground'
                            )}
                          >
                            {product.inStock ? 'В наличии' : 'Нет'}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                          {product.description}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <span className="font-bold text-sm text-primary">
                            {formatPrice(product.price, product.currency)}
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
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        onClick={() => openEditDialog(product)}
                      >
                        <Pencil className="w-3 h-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 shrink-0 text-destructive hover:text-destructive"
                        onClick={() => handleDeleteProduct(product.id)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Диалог добавления/редактирования товара */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="w-5 h-5 text-primary" />
              {editingProduct ? 'Редактировать товар' : 'Новый товар'}
            </DialogTitle>
            <DialogDescription>
              {editingProduct ? 'Измените данные товара' : 'Заполните информацию о товаре'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Название *</label>
              <Input
                placeholder="iPhone 15 Pro Max"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Описание</label>
              <Textarea
                placeholder="Опишите товар..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={3}
                className="resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Цена</label>
                <Input
                  type="number"
                  placeholder="0"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Валюта</label>
                <Input
                  placeholder="₸"
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">URL изображения</label>
              <Input
                placeholder="https://example.com/photo.jpg"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Категория</label>
              <Input
                placeholder="Электроника"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, inStock: !form.inStock })}
                className={cn(
                  'w-10 h-6 rounded-full relative transition-colors',
                  form.inStock ? 'bg-emerald-500' : 'bg-muted'
                )}
              >
                <div
                  className={cn(
                    'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform',
                    form.inStock ? 'translate-x-[18px]' : 'translate-x-0.5'
                  )}
                />
              </button>
              <span className="text-sm text-muted-foreground">В наличии</span>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              Отмена
            </Button>
            <Button onClick={handleSaveProduct} disabled={!form.name.trim()}>
              {editingProduct ? 'Сохранить' : 'Добавить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
