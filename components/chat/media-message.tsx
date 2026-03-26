'use client'

import React, { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Image as ImageIcon,
  Play,
  Pause,
  Volume2,
  FileText,
  Download,
  Maximize2,
  Mic,
  Loader2,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Message } from '@/lib/types'

interface MediaMessageProps {
  message: Message
}

export function MediaMessage({ message }: MediaMessageProps) {
  const { mediaUrl, mediaType, content } = message
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioProgress, setAudioProgress] = useState(0)
  const [audioDuration, setAudioDuration] = useState(0)
  const [showTranscript, setShowTranscript] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)

  if (!mediaUrl) return null

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = Math.floor(seconds % 60)
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const toggleAudio = () => {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
    } else {
      audioRef.current.play()
    }
    setIsPlaying(!isPlaying)
  }

  // ── Изображение ──────────────────────────────────────────────────
  if (mediaType === 'image') {
    return (
      <>
        <div className="relative group cursor-pointer rounded-lg overflow-hidden max-w-[280px]" onClick={() => setLightboxOpen(true)}>
          {!imageLoaded && (
            <div className="w-full h-40 bg-muted/50 animate-pulse rounded-lg flex items-center justify-center">
              <ImageIcon className="w-6 h-6 text-muted-foreground/30" />
            </div>
          )}
          <img
            src={mediaUrl}
            alt="Фото"
            className={cn(
              'w-full rounded-lg object-cover max-h-[300px] transition-transform duration-300 group-hover:scale-[1.02]',
              !imageLoaded && 'hidden'
            )}
            onLoad={() => setImageLoaded(true)}
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors rounded-lg flex items-center justify-center">
            <Maximize2 className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-md" />
          </div>
        </div>
        {content && (
          <p className="text-sm whitespace-pre-wrap break-words mt-1.5">{content}</p>
        )}

        {/* Лайтбокс */}
        <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
          <DialogContent className="max-w-[90vw] max-h-[90vh] p-0 bg-black/95 border-none overflow-hidden" showCloseButton={false}>
            <DialogTitle className="sr-only">Просмотр изображения</DialogTitle>
            <button
              onClick={() => setLightboxOpen(false)}
              className="absolute top-3 right-3 z-50 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={mediaUrl}
              alt="Фото"
              className="w-full h-full object-contain max-h-[85vh]"
            />
          </DialogContent>
        </Dialog>
      </>
    )
  }

  // ── Видео ────────────────────────────────────────────────────────
  if (mediaType === 'video') {
    return (
      <div className="max-w-[320px] space-y-1.5">
        <div className="relative rounded-lg overflow-hidden bg-black">
          <video
            src={mediaUrl}
            controls
            className="w-full max-h-[300px] rounded-lg"
            preload="metadata"
          />
        </div>
        {content && (
          <p className="text-sm whitespace-pre-wrap break-words">{content}</p>
        )}
      </div>
    )
  }

  // ── Аудио ────────────────────────────────────────────────────────
  if (mediaType === 'audio') {
    return (
      <div className="min-w-[240px] max-w-[300px] space-y-1.5">
        {/* Аудиоплеер */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={toggleAudio}
            className={cn(
              'shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all',
              'bg-primary text-primary-foreground hover:bg-primary/90',
              'shadow-md shadow-primary/20'
            )}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" />
            )}
          </button>

          <div className="flex-1 space-y-1">
            {/* Прогресс-бар */}
            <div className="relative h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-primary rounded-full transition-all"
                style={{ width: `${audioDuration ? (audioProgress / audioDuration) * 100 : 0}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
              <span>{formatTime(audioProgress)}</span>
              <span>{formatTime(audioDuration)}</span>
            </div>
          </div>
        </div>

        <audio
          ref={audioRef}
          src={mediaUrl}
          preload="metadata"
          onTimeUpdate={() => {
            if (audioRef.current) setAudioProgress(audioRef.current.currentTime)
          }}
          onLoadedMetadata={() => {
            if (audioRef.current) setAudioDuration(audioRef.current.duration)
          }}
          onEnded={() => {
            setIsPlaying(false)
            setAudioProgress(0)
          }}
        />

        {/* Транскрипция */}
        {content && (
          <div>
            <button
              onClick={() => setShowTranscript(!showTranscript)}
              className="flex items-center gap-1 text-[11px] text-primary/70 hover:text-primary transition-colors"
            >
              <Mic className="w-3 h-3" />
              <span>{showTranscript ? 'Скрыть' : 'Транскрипция'}</span>
            </button>
            {showTranscript && (
              <div className="mt-1.5 p-2.5 bg-muted/50 rounded-lg border border-border/30">
                <p className="text-xs text-muted-foreground leading-relaxed italic">
                  «{content}»
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  // ── Документ (fallback) ──────────────────────────────────────────
  return (
    <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg border border-border/30 max-w-[280px]">
      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
        <FileText className="w-5 h-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{content || 'Документ'}</p>
        <p className="text-xs text-muted-foreground">Файл</p>
      </div>
      <a
        href={mediaUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="shrink-0"
      >
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <Download className="w-4 h-4" />
        </Button>
      </a>
    </div>
  )
}
