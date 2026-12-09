import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CreatedModal } from './CreatedModal'

vi.mock('@/shared/ui/Modal', () => ({
  Modal: ({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) =>
    isOpen ? <div role="dialog">{children}</div> : null,
}))

describe('CreatedModal', () => {
  const onFinish = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('не рендерится, когда isOpen=false', () => {
    render(<CreatedModal isOpen={false} onFinish={onFinish} />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('показывает сообщение об успешном создании и кнопку «Готово»', () => {
    render(<CreatedModal isOpen onFinish={onFinish} />)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Ваше предложение создано')).toBeInTheDocument()
    expect(screen.getByText('Теперь вы можете предложить обмен')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Готово' })).toBeInTheDocument()
  })

  it('кнопка «Готово» вызывает onFinish', async () => {
    render(<CreatedModal isOpen onFinish={onFinish} />)

    await userEvent.click(screen.getByRole('button', { name: 'Готово' }))

    expect(onFinish).toHaveBeenCalledTimes(1)
  })
})
