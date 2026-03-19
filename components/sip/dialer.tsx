'use client'

import React, { useState } from 'react'
import { 
  X, 
  Phone, 
  Delete, 
  Asterisk, 
  Hash, 
  ChevronDown 
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSip } from '@/components/sip/sip-provider'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'

interface DialerProps {
  onClose: () => void
}

export function Dialer({ onClose }: DialerProps) {
  const { makeCall, callState } = useSip()
  const [phoneNumber, setPhoneNumber] = useState('')

  const handleDigit = (digit: string) => {
    setPhoneNumber(prev => prev + digit)
  }

  const handleDelete = () => {
    setPhoneNumber(prev => prev.slice(0, -1))
  }

  const handleCall = () => {
    if (phoneNumber.trim()) {
      makeCall(phoneNumber)
      onClose()
    }
  }

  // Keyboard support
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Numbers
      if (/[0-9]/.test(e.key)) {
        handleDigit(e.key)
      } else if (e.key === '*') {
        handleDigit('*')
      } else if (e.key === '#') {
        handleDigit('#')
      } else if (e.key === 'Backspace') {
        handleDelete()
      } else if (e.key === 'Enter') {
        if (phoneNumber.trim() && callState === 'idle') {
          handleCall()
        }
      } else if (e.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [phoneNumber, callState, onClose])

  const digits = [
    { num: '1', letters: '' },
    { num: '2', letters: 'ABC' },
    { num: '3', letters: 'DEF' },
    { num: '4', letters: 'GHI' },
    { num: '5', letters: 'JKL' },
    { num: '6', letters: 'MNO' },
    { num: '7', letters: 'PQRS' },
    { num: '8', letters: 'TUV' },
    { num: '9', letters: 'WXYZ' },
    { num: '*', letters: '' },
    { num: '0', letters: '+' },
    { num: '#', letters: '' },
  ]

  return (
    <Card className="w-72 shadow-2xl border-primary/20 animate-in slide-in-from-bottom-5 fade-in duration-300 overflow-hidden bg-card">
      <div className="bg-primary/5 p-3 flex items-center justify-between border-b border-primary/10">
        <div className="flex items-center gap-2">
           <Phone className="w-3.5 h-3.5 text-primary" />
           <span className="text-xs font-black uppercase tracking-widest text-primary">Набор номера</span>
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full hover:bg-black/5 dark:hover:bg-white/5" onClick={onClose}>
          <X className="w-3.5 h-3.5" />
        </Button>
      </div>
      
      <CardContent className="p-5 flex flex-col items-center">
        {/* Number Display */}
        <div className="w-full mb-6 pb-2 border-b-2 border-border/50 flex items-center justify-between min-h-[48px]">
          <span className="text-2xl font-black text-foreground tracking-tight flex-1 truncate text-center">
            {phoneNumber || <span className="text-muted-foreground/30">Введите номер</span>}
          </span>
          {phoneNumber && (
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-500" onClick={handleDelete}>
              <Delete className="w-4 h-4" />
            </Button>
          )}
        </div>

        {/* Dialpad Grid */}
        <div className="grid grid-cols-3 gap-3 w-full">
          {digits.map((d) => (
            <button
              key={d.num}
              onClick={() => handleDigit(d.num)}
              className="group flex flex-col items-center justify-center h-14 w-full rounded-2xl bg-muted/30 border border-border shadow-sm hover:border-primary/30 hover:bg-primary/5 active:scale-95 transition-all"
            >
              <span className="text-xl font-black text-foreground group-hover:text-primary leading-none">
                {d.num === '*' ? <Asterisk className="w-5 h-5" /> : d.num}
              </span>
              {d.letters && <span className="text-[8px] font-bold text-muted-foreground tracking-widest group-hover:text-primary/40 uppercase">{d.letters}</span>}
            </button>
          ))}
        </div>

        {/* Big Call Button */}
        <Button 
          className="mt-6 w-full h-14 rounded-2xl bg-primary hover:bg-emerald-600 text-white shadow-lg shadow-primary/20 flex items-center justify-center gap-3 font-black text-lg transition-all active:scale-[0.98]"
          disabled={!phoneNumber || callState !== 'idle'}
          onClick={handleCall}
        >
          <Phone className="w-5 h-5 fill-current" />
          ПОЗВОНИТЬ
        </Button>
      </CardContent>
    </Card>
  )
}
