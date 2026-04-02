'use client'

import { useEffect, useState } from 'react'
import { catalog } from '@/lib/api'
import { Header } from '@/components/dashboard/header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Image, Globe, Box, X } from 'lucide-react'

const CATEGORIES = [
  { value: 'cottage', label: '🏠 Домики', color: 'bg-green-500/20 text-green-400' },
  { value: 'restaurant', label: '🍽️ Рестораны', color: 'bg-orange-500/20 text-orange-400' },
  { value: 'activity', label: '🎯 Досуг', color: 'bg-blue-500/20 text-blue-400' },
  { value: 'service', label: '🔧 Услуги', color: 'bg-purple-500/20 text-purple-400' },
]

interface CatalogItem {
  id: number
  name: string
  description: string | null
  category: string
  images: string[] | null
  tour_3d_url: string | null
  website_url: string | null
  price_weekday: string | null
  price_weekend: string | null
  capacity: number | null
  features: string[] | null
  is_active: boolean
  sort_order: number
}

const emptyItem: Partial<CatalogItem> = {
  name: '', description: '', category: 'cottage',
  tour_3d_url: '', website_url: '',
  price_weekday: '', price_weekend: '',
  capacity: null, features: [], is_active: true, sort_order: 0,
}

export default function CatalogPage() {
  const [items, setItems] = useState<CatalogItem[]>([])
  const [loading, setLoading] = useState(true)
  const [isOpen, setIsOpen] = useState(false)
  const [editing, setEditing] = useState<CatalogItem | null>(null)
  const [form, setForm] = useState<Partial<CatalogItem>>(emptyItem)
  const [files, setFiles] = useState<File[]>([])
  const [featureInput, setFeatureInput] = useState('')
  const [filterCategory, setFilterCategory] = useState<string>('all')

  const loadData = async () => {
    try {
      const data = await catalog.list(filterCategory === 'all' ? undefined : filterCategory)
      setItems(data)
    } catch { toast.error('Ошибка загрузки каталога') }
    finally { setLoading(false) }
  }

  useEffect(() => { loadData() }, [filterCategory])

  const openCreate = () => {
    setEditing(null)
    setForm({ ...emptyItem })
    setFiles([])
    setIsOpen(true)
  }

  const openEdit = (item: CatalogItem) => {
    setEditing(item)
    setForm({ ...item })
    setFiles([])
    setIsOpen(true)
  }

  const handleSave = async () => {
    if (!form.name) { toast.error('Введите название'); return }

    const fd = new FormData()
    fd.append('name', form.name || '')
    fd.append('description', form.description || '')
    fd.append('category', form.category || 'cottage')
    fd.append('tour_3d_url', form.tour_3d_url || '')
    fd.append('website_url', form.website_url || '')
    fd.append('price_weekday', String(form.price_weekday || 0))
    fd.append('price_weekend', String(form.price_weekend || 0))
    fd.append('capacity', String(form.capacity || 0))
    fd.append('is_active', form.is_active ? '1' : '0')
    fd.append('sort_order', String(form.sort_order || 0))

    if (form.features?.length) {
      form.features.forEach((f, i) => fd.append(`features[${i}]`, f))
    }

    files.forEach(f => fd.append('images[]', f))

    try {
      if (editing) {
        await catalog.update(String(editing.id), fd)
        toast.success('Обновлено')
      } else {
        await catalog.create(fd)
        toast.success('Создано')
      }
      setIsOpen(false)
      loadData()
    } catch (e: any) {
      toast.error('Ошибка: ' + e.message)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Удалить элемент каталога?')) return
    await catalog.delete(String(id))
    toast.success('Удалено')
    loadData()
  }

  const addFeature = () => {
    if (!featureInput.trim()) return
    setForm(prev => ({ ...prev, features: [...(prev.features || []), featureInput.trim()] }))
    setFeatureInput('')
  }

  const removeFeature = (idx: number) => {
    setForm(prev => ({
      ...prev,
      features: (prev.features || []).filter((_, i) => i !== idx),
    }))
  }

  const getCategoryInfo = (cat: string) => CATEGORIES.find(c => c.value === cat) || CATEGORIES[0]
  const apiBase = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:8000`
    : ''

  return (
    <div className="flex flex-col h-full bg-slate-50/50 dark:bg-zinc-950">
      <Header />
      <main className="flex-1 p-6 overflow-auto">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50">Каталог</h1>
              <p className="text-muted-foreground text-sm">Домики, рестораны, досуг — ИИ использует каталог автоматически</p>
            </div>
        <Button onClick={openCreate}><Plus className="w-4 h-4 mr-2" /> Добавить</Button>
      </div>

      {/* Фильтр по категориям */}
      <div className="flex gap-2 flex-wrap">
        <Button size="sm" variant={filterCategory === 'all' ? 'default' : 'outline'} onClick={() => setFilterCategory('all')}>Все</Button>
        {CATEGORIES.map(c => (
          <Button key={c.value} size="sm" variant={filterCategory === c.value ? 'default' : 'outline'} onClick={() => setFilterCategory(c.value)}>{c.label}</Button>
        ))}
      </div>

      {/* Список */}
      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Загрузка...</div>
      ) : items.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">Каталог пуст. Добавьте первый элемент.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map(item => {
            const cat = getCategoryInfo(item.category)
            return (
              <Card key={item.id} className={`overflow-hidden ${!item.is_active ? 'opacity-50' : ''}`}>
                {/* Превью картинки */}
                {item.images && item.images.length > 0 && (
                  <div className="h-40 overflow-hidden bg-muted">
                    <img
                      src={`${apiBase}/storage/${item.images[0]}`}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold">{item.name}</h3>
                      <Badge variant="secondary" className={cat.color}>{cat.label}</Badge>
                    </div>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(item)}><Pencil className="w-4 h-4" /></Button>
                      <Button size="icon" variant="ghost" className="text-destructive" onClick={() => handleDelete(item.id)}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </div>

                  {item.description && <p className="text-sm text-muted-foreground line-clamp-2">{item.description}</p>}

                  <div className="flex gap-4 text-sm">
                    {item.price_weekday && <span>Будни: <strong>{Number(item.price_weekday).toLocaleString()} ₸</strong></span>}
                    {item.price_weekend && <span>Выходные: <strong>{Number(item.price_weekend).toLocaleString()} ₸</strong></span>}
                  </div>

                  <div className="flex gap-2 flex-wrap">
                    {item.images && <Badge variant="outline"><Image className="w-3 h-3 mr-1" />{item.images.length} фото</Badge>}
                    {item.tour_3d_url && <Badge variant="outline"><Box className="w-3 h-3 mr-1" />3D тур</Badge>}
                    {item.website_url && <Badge variant="outline"><Globe className="w-3 h-3 mr-1" />Сайт</Badge>}
                    {item.capacity && <Badge variant="outline">👥 {item.capacity}</Badge>}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Диалог создания/редактирования */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Редактировать' : 'Новый элемент каталога'}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Название *</Label>
                <Input value={form.name || ''} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Домик 'Сосновый'" />
              </div>
              <div className="space-y-2">
                <Label>Категория</Label>
                <Select value={form.category || 'cottage'} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Описание</Label>
              <Textarea value={form.description || ''} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={3} placeholder="Уютный домик в сосновом бору..." />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Цена (будни) ₸</Label>
                <Input type="number" value={form.price_weekday || ''} onChange={e => setForm(p => ({ ...p, price_weekday: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Цена (выходные) ₸</Label>
                <Input type="number" value={form.price_weekend || ''} onChange={e => setForm(p => ({ ...p, price_weekend: e.target.value }))} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Вместимость (чел)</Label>
                <Input type="number" value={form.capacity || ''} onChange={e => setForm(p => ({ ...p, capacity: Number(e.target.value) }))} />
              </div>
              <div className="space-y-2">
                <Label>Сортировка</Label>
                <Input type="number" value={form.sort_order || 0} onChange={e => setForm(p => ({ ...p, sort_order: Number(e.target.value) }))} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Ссылка на 3D тур</Label>
              <Input value={form.tour_3d_url || ''} onChange={e => setForm(p => ({ ...p, tour_3d_url: e.target.value }))} placeholder="https://my.matterport.com/show/..." />
            </div>

            <div className="space-y-2">
              <Label>Ссылка на сайт</Label>
              <Input value={form.website_url || ''} onChange={e => setForm(p => ({ ...p, website_url: e.target.value }))} placeholder="https://balqaragai.kz/cottage/1" />
            </div>

            {/* Загрузка картинок */}
            <div className="space-y-2">
              <Label>Картинки</Label>
              {editing?.images && editing.images.length > 0 && (
                <div className="flex gap-2 flex-wrap mb-2">
                  {editing.images.map((img, i) => (
                    <div key={i} className="relative w-20 h-20 rounded overflow-hidden border">
                      <img src={`${apiBase}/storage/${img}`} alt="" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              )}
              <Input type="file" accept="image/*" multiple onChange={e => setFiles(Array.from(e.target.files || []))} />
              {files.length > 0 && <p className="text-xs text-muted-foreground">Выбрано: {files.length} файл(ов)</p>}
            </div>

            {/* Особенности */}
            <div className="space-y-2">
              <Label>Особенности</Label>
              <div className="flex gap-2">
                <Input value={featureInput} onChange={e => setFeatureInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addFeature())} placeholder="Wi-Fi, Баня, Бассейн..." />
                <Button type="button" variant="outline" onClick={addFeature}>+</Button>
              </div>
              <div className="flex gap-1 flex-wrap">
                {(form.features || []).map((f, i) => (
                  <Badge key={i} variant="secondary" className="cursor-pointer" onClick={() => removeFeature(i)}>{f} <X className="w-3 h-3 ml-1" /></Badge>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Switch checked={form.is_active ?? true} onCheckedChange={v => setForm(p => ({ ...p, is_active: v }))} />
              <Label>Активен</Label>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setIsOpen(false)}>Отмена</Button>
              <Button onClick={handleSave}>{editing ? 'Сохранить' : 'Создать'}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
        </div>
      </main>
    </div>
  )
}
