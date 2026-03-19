'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import type { Deal, DealStage } from '@/lib/types'
import { usersArr as usersApi, deals as dealsApi } from '@/lib/api'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

interface DealFormModalProps {
  deal: Deal | null
  isOpen: boolean
  onClose: () => void
  onUpdate: (updatedDeal: Deal) => void
}

const stages: { id: DealStage; label: string }[] = [
  { id: 'first_contact', label: 'Первый контакт' },
  { id: 'qualification', label: 'Квалификация' },
  { id: 'proposal', label: 'Предложение' },
  { id: 'negotiation', label: 'Переговоры' },
  { id: 'closed_won', label: 'Закрыто (выиграно)' },
  { id: 'closed_lost', label: 'Закрыто (проиграно)' },
]

export function DealFormModal({ deal, isOpen, onClose, onUpdate }: DealFormModalProps) {
  const [loading, setLoading] = useState(false)
  const [managers, setManagers] = useState<{ id: string; name: string }[]>([])
  const [formData, setFormData] = useState({
    title: '',
    value: 0,
    stage: 'first_contact' as DealStage,
    assignedTo: '',
  })

  useEffect(() => {
    if (deal) {
      setFormData({
        title: deal.title,
        value: deal.value,
        stage: deal.stage,
        assignedTo: deal.assignedTo,
      })
    } else {
      setFormData({
        title: '',
        value: 0,
        stage: 'first_contact',
        assignedTo: '',
      })
    }
  }, [deal])

  useEffect(() => {
    if (isOpen) {
      usersApi.list()
        .then(res => {
          const list = Array.isArray(res) ? res : (res as any).data || []
          setManagers(list.map((u: any) => ({ id: String(u.id), name: u.name })))
        })
        .catch(console.error)
    }
  }, [isOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setLoading(true)
      let res
      if (deal) {
        res = await dealsApi.update(deal.id, formData)
        toast.success('Сделка обновлена')
      } else {
        res = await dealsApi.create(formData)
        toast.success('Сделка создана')
      }
      const updatedDeal = (res as any).data || res
      onUpdate(updatedDeal)
      onClose()
    } catch (error) {
      console.error('Failed to save deal:', error)
      toast.error('Ошибка сохранения сделки')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{deal ? 'Редактирование сделки' : 'Новая сделка'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="title">Название / № чека (если есть)</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="value">Сумма (тг)</Label>
            <Input
              id="value"
              type="number"
              value={formData.value}
              onChange={(e) => setFormData({ ...formData, value: parseInt(e.target.value) || 0 })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="stage">Этап</Label>
            <Select
              value={formData.stage}
              onValueChange={(value: DealStage) => setFormData({ ...formData, stage: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Выберите этап" />
              </SelectTrigger>
              <SelectContent>
                {stages.map((stage) => (
                  <SelectItem key={stage.id} value={stage.id}>
                    {stage.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="assignedTo">Ответственный</Label>
            <Select
              value={formData.assignedTo}
              onValueChange={(value) => setFormData({ ...formData, assignedTo: value })}
            >
              <SelectTrigger>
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
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Отмена
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Сохранить
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
