'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import type { Lead, LeadSource } from '@/lib/types'
import { auth } from '@/lib/api'

interface LeadFormProps {
  lead?: Lead
  onSubmit: (data: Partial<Lead>) => void
  onCancel: () => void
}

interface ManagerOption {
  id: string
  name: string
}

export function LeadForm({ lead, onSubmit, onCancel }: LeadFormProps) {
  const [managers, setManagers] = useState<ManagerOption[]>([])
  const [formData, setFormData] = useState({
    name: lead?.name || '',
    phone: lead?.phone || '',
    email: lead?.email || '',
    company: lead?.company || '',
    source: lead?.source || 'other' as LeadSource,
    value: lead?.value?.toString() || '',
    assignedTo: lead?.assignedTo || '',
    tags: lead?.tags?.join(', ') || '',
  })

  useEffect(() => {
    // Загружаем список менеджеров
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'}/users`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('crm_token')}`,
        Accept: 'application/json',
      },
    })
      .then(r => r.json())
      .then(data => {
        const list = Array.isArray(data) ? data : data.data || []
        setManagers(list.map((u: any) => ({ id: String(u.id), name: u.name })))
      })
      .catch(() => {})
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      name: formData.name,
      phone: formData.phone,
      email: formData.email || undefined,
      company: formData.company || undefined,
      source: formData.source,
      value: formData.value ? parseInt(formData.value) : undefined,
      assignedTo: formData.assignedTo || undefined,
      tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : [],
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">Имя *</FieldLabel>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Иван Петров"
            required
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="phone">Телефон *</FieldLabel>
          <Input
            id="phone"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="+7 (777) 123-45-67"
            required
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="ivan@example.com"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="company">Компания</FieldLabel>
          <Input
            id="company"
            value={formData.company}
            onChange={(e) => setFormData({ ...formData, company: e.target.value })}
            placeholder='ТОО "Компания"'
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel htmlFor="source">Источник</FieldLabel>
            <Select
              value={formData.source}
              onValueChange={(value: LeadSource) => setFormData({ ...formData, source: value })}
            >
              <SelectTrigger id="source">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="phone">Телефон</SelectItem>
                <SelectItem value="website">Сайт</SelectItem>
                <SelectItem value="referral">Рекомендация</SelectItem>
                <SelectItem value="other">Другое</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor="value">Сумма сделки (тг)</FieldLabel>
            <Input
              id="value"
              type="number"
              value={formData.value}
              onChange={(e) => setFormData({ ...formData, value: e.target.value })}
              placeholder="500000"
            />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="assignedTo">Ответственный менеджер</FieldLabel>
          <Select
            value={formData.assignedTo}
            onValueChange={(value) => setFormData({ ...formData, assignedTo: value })}
          >
            <SelectTrigger id="assignedTo">
              <SelectValue placeholder="Выберите менеджера" />
            </SelectTrigger>
            <SelectContent>
              {managers.map((manager) => (
                <SelectItem key={manager.id} value={manager.id}>
                  {manager.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel htmlFor="tags">Теги (через запятую)</FieldLabel>
          <Input
            id="tags"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            placeholder="vip, банкет, корпоратив"
          />
        </Field>
      </FieldGroup>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Отмена
        </Button>
        <Button type="submit">
          {lead ? 'Сохранить' : 'Создать лида'}
        </Button>
      </div>
    </form>
  )
}
