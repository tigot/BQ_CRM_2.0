'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  MessageSquare,
  Phone,
  Building2,
} from 'lucide-react'
import type { Client } from '@/lib/types'
import { useSip } from '@/components/sip/sip-provider'

interface ClientsTableProps {
  clients: Client[]
  onEdit: (client: Client) => void
  onDelete?: (id: string) => void
  canDelete?: boolean
}

export function ClientsTable({ clients, onEdit, onDelete, canDelete = false }: ClientsTableProps) {
  const { makeCall } = useSip()

  const formatCurrency = (value?: number) => {
    if (!value) return '-'
    return new Intl.NumberFormat('ru-KZ', {
      style: 'currency',
      currency: 'KZT',
      maximumFractionDigits: 0,
    }).format(value)
  }

  return (
    <div className="border rounded-lg bg-card overflow-hidden">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="font-semibold">Клиент</TableHead>
            <TableHead className="font-semibold">Контакты</TableHead>
            <TableHead className="font-semibold">Компания</TableHead>
            <TableHead className="font-semibold">Статистика продаж</TableHead>
            <TableHead className="font-semibold">Теги</TableHead>
            <TableHead className="w-[50px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {clients.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-12 text-muted-foreground bg-muted/10">
                <div className="flex flex-col items-center justify-center gap-2">
                   <svg className="w-10 h-10 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                   </svg>
                   <span>Клиенты не найдены</span>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            clients.map((client) => {
              const initials = client.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .toUpperCase()

              return (
                <TableRow 
                  key={client.id} 
                  className="group cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => onEdit(client)}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="w-9 h-9 border shadow-sm group-hover:shadow-md transition-shadow">
                        <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col">
                        <p className="font-medium leading-none group-hover:text-primary transition-colors">{client.name}</p>
                        <p className="text-xs text-muted-foreground mt-1 font-mono">
                          ID: {client.id.split('-')[0]}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-sm font-mono">
                         <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                         {client.phone}
                      </div>
                      {client.email && (
                        <div className="text-sm text-muted-foreground truncate max-w-[200px]">
                          {client.email}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    {client.company ? (
                      <div className="flex items-center gap-1.5 text-sm">
                        <Building2 className="w-4 h-4 text-muted-foreground" />
                        <span className="truncate max-w-[150px]">{client.company}</span>
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/30"></span> физ. лицо
                      </span>
                    )}
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-semibold text-primary">
                        {formatCurrency(client.totalValue || 0)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Успешных сделок: <span className="font-medium text-foreground">{client.totalDeals || 0}</span>
                      </span>
                    </div>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                     {client.tags && client.tags.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                           {client.tags.slice(0, 2).map((tag, i) => (
                              <Badge key={i} variant="secondary" className="text-[10px] px-2 py-0.5 font-medium whitespace-nowrap bg-secondary/50 hover:bg-secondary">
                                 {tag}
                              </Badge>
                           ))}
                           {client.tags.length > 2 && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0.5 bg-background">
                                 +{client.tags.length - 2}
                              </Badge>
                           )}
                        </div>
                     ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                     )}
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/clients/${client.id}`} className="cursor-pointer">
                            <Eye className="w-4 h-4 mr-2" />
                            Просмотр профиля
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer" onClick={() => onEdit(client)}>
                          <Edit className="w-4 h-4 mr-2" />
                          Редактировать
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/chat?phone=${client.phone}`} className="cursor-pointer">
                            <MessageSquare className="w-4 h-4 mr-2" />
                            WhatsApp чат
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer" onClick={() => makeCall(client.phone)}>
                          <Phone className="w-4 h-4 mr-2" />
                          SIP звонок
                        </DropdownMenuItem>
                        {canDelete && onDelete && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive cursor-pointer"
                              onClick={() => onDelete(client.id)}
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Удалить клиента
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )
}
