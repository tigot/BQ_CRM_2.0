'use client'

import { MessageSquare } from 'lucide-react'

export function EmptyChatState() {
  return (
    <div className="flex-1 flex items-center justify-center bg-muted/30">
      <div className="text-center">
        <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
          <MessageSquare className="w-10 h-10 text-muted-foreground" />
        </div>
        <h3 className="text-xl font-semibold mb-2">Выберите чат</h3>
        <p className="text-muted-foreground max-w-sm">
          Выберите диалог из списка слева, чтобы начать общение с клиентом
        </p>
      </div>
    </div>
  )
}
