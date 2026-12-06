import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { OfferModal } from './OfferModal'

vi.mock('@/shared/ui/Modal', () => ({
  Modal: ({
    isOpen,
    title,
    subtitle,
    children,
  }: {
    isOpen: boolean
    title: string
    subtitle: string
    children: React.ReactNode
  }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <h2>{title}</h2>
        <p>{subtitle}</p>
        {children}
      </div>
    ) : null,
}))

const baseProps = {
  isOpen: true,
  onClose: vi.fn(),
  categoryName: 'Музыка',
  subcategoryName: 'Гитара',
  title: 'Гитара для начинающих',
  description: 'Базовые аккорды и разбор простых песен',
  images: ['img-1', 'img-2', 'img-3', 'img-4', 'img-5'],
  onDone: vi.fn(),
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('OfferModal > видимость', () => {
  it('не рендерится, когда isOpen=false', () => {
    render(<OfferModal {...baseProps} isOpen={false} />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('рендерится с заголовком и подзаголовком', () => {
    render(<OfferModal {...baseProps} />)

    expect(screen.getByRole('dialog', { name: 'Ваше предложение' })).toBeInTheDocument()
    expect(
      screen.getByText('Пожалуйста, проверьте и подтвердите правильность данных'),
    ).toBeInTheDocument()
  })
})

describe('OfferModal > содержимое', () => {
  it('показывает название, категорию с подкатегорией и описание', () => {
    render(<OfferModal {...baseProps} />)

    expect(screen.getByRole('heading', { name: 'Гитара для начинающих' })).toBeInTheDocument()
    expect(screen.getByText('Музыка · Гитара')).toBeInTheDocument()
    expect(screen.getByText('Базовые аккорды и разбор простых песен')).toBeInTheDocument()
  })

  it('без подкатегории показывает только категорию', () => {
    render(<OfferModal {...baseProps} subcategoryName={undefined} />)

    expect(screen.getByText('Музыка')).toBeInTheDocument()
  })

  it('показывает главное фото, превью и оверлей «+N»', () => {
    render(<OfferModal {...baseProps} />) // 5 изображений: главное + 3 превью + «+1»

    expect(screen.getByAltText('Фото навыка: Гитара для начинающих')).toBeInTheDocument()
    expect(screen.getByAltText('Превью 2')).toBeInTheDocument()
    expect(screen.getByAltText('Превью 3')).toBeInTheDocument()
    expect(screen.getByAltText('Превью 4')).toBeInTheDocument()
    expect(screen.getByText('+1')).toBeInTheDocument()
  })

  it('не рендерит галерею без изображений', () => {
    render(<OfferModal {...baseProps} images={[]} />)

    expect(screen.queryByAltText('Фото навыка: Гитара для начинающих')).not.toBeInTheDocument()
  })
})

describe('OfferModal > действия', () => {
  it('кнопка «Редактировать» вызывает onClose', async () => {
    render(<OfferModal {...baseProps} />)

    await userEvent.click(screen.getByRole('button', { name: 'Редактировать' }))

    expect(baseProps.onClose).toHaveBeenCalledTimes(1)
  })

  it('кнопка «Готово» вызывает onDone', async () => {
    render(<OfferModal {...baseProps} />)

    await userEvent.click(screen.getByRole('button', { name: 'Готово' }))

    expect(baseProps.onDone).toHaveBeenCalledTimes(1)
  })
})
