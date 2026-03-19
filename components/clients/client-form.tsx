'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Client } from '@/lib/types'
import { Loader2 } from 'lucide-react'

interface ClientFormProps {
  client?: Client
  onSubmit: (data: Partial<Client>) => Promise<void>
  onCancel: () => void
}

export function ClientForm({ client, onSubmit, onCancel }: ClientFormProps) {
  const [formData, setFormData] = useState<Partial<Client>>({
    name: client?.name || '',
    phone: client?.phone || '',
    email: client?.email || '',
    company: client?.company || '',
    address: client?.address || '',
  })
  
  const [tagsInput, setTagsInput] = useState(client?.tags?.join(', ') || '')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const payload = {
        ...formData,
        tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
      }
      await onSubmit(payload)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 py-4">
      <div className="grid gap-2">
        <Label htmlFor="name">ФИО клиента</Label>
        <Input
          id="name"
          placeholder="Иванов Иван"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="phone">Номер телефона</Label>
        <Input
          id="phone"
          placeholder="77001234567"
          value={formData.phone}
          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          required
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="ivanov@example.com"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="company">Компания</Label>
        <Input
          id="company"
          placeholder="ООО Ромашка"
          value={formData.company}
          onChange={(e) => setFormData({ ...formData, company: e.target.value })}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="address">Адрес</Label>
        <Input
          id="address"
          placeholder="г. Астана, ул. Абая 1"
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="tags">Теги (через запятую)</Label>
        <Input
          id="tags"
          placeholder="VIP, Постоянный, Лояльный"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
        />
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Отмена
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Сохранить
        </Button>
      </div>
    </form>
  )
}
