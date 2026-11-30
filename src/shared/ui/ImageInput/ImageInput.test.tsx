import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ImageInput } from './ImageInput'

const createFile = (name: string, type: string) => new File(['image'], name, { type })

describe('ImageInput', () => {
  it('открывает выбор файлов по кнопке и с клавиатуры', async () => {
    const user = userEvent.setup()
    render(<ImageInput />)

    const input = screen.getByLabelText('Загрузить изображение') as HTMLInputElement
    const clickSpy = vi.spyOn(input, 'click')
    const trigger = screen.getByRole('button', { name: 'Выбрать изображение' })

    await user.click(trigger)
    expect(clickSpy).toHaveBeenCalledTimes(1)

    trigger.focus()
    await user.keyboard('{Enter}')
    expect(clickSpy).toHaveBeenCalledTimes(2)

    await user.keyboard(' ')
    expect(clickSpy).toHaveBeenCalledTimes(3)
  })

  it('отображает превью принятых изображений и позволяет удалить выбранное', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(<ImageInput multiple onChange={onChange} />)

    const input = screen.getByLabelText('Загрузить изображение')
    await user.upload(input, [
      createFile('skill-1.png', 'image/png'),
      createFile('skill-2.jpg', 'image/jpeg'),
    ])

    await waitFor(() => {
      expect(screen.getByAltText('Превью изображения 1')).toBeInTheDocument()
      expect(screen.getByAltText('Превью изображения 2')).toBeInTheDocument()
    })

    expect(onChange).toHaveBeenCalledOnce()
    expect(onChange.mock.calls[0][0]).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Удалить изображение 1' }))

    expect(screen.queryByAltText('Превью изображения 2')).not.toBeInTheDocument()
    expect(screen.getByAltText('Превью изображения 1')).toBeInTheDocument()
    expect(onChange.mock.calls[1][0]).toHaveLength(1)
  })

  it('показывает ошибку и не добавляет файл неверного формата', async () => {
    const onChange = vi.fn()

    render(<ImageInput acceptedFormats={['image/jpeg', 'image/png']} onChange={onChange} />)

    fireEvent.change(screen.getByLabelText('Загрузить изображение'), {
      target: { files: [createFile('resume.pdf', 'application/pdf')] },
    })

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Неверный формат файла "resume.pdf". Разрешены только: JPEG, PNG.',
    )
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('поддерживает disabled и дополнительный className', async () => {
    const user = userEvent.setup()
    const { container } = render(<ImageInput disabled className="custom-picker" />)

    expect(container.firstChild).toHaveClass('custom-picker')

    const input = screen.getByLabelText('Загрузить изображение')
    expect(input).toBeDisabled()

    const clickSpy = vi.spyOn(input, 'click')
    await user.click(screen.getByRole('button', { name: 'Выбрать изображение' }))

    expect(clickSpy).not.toHaveBeenCalled()
  })
})
