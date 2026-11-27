import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Toast } from './Toast'
import { ToastContainer } from './ToastContainer'
import { ToastProvider, useToast } from './ToastProvider'

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('отображает заголовок и текст', () => {
    render(<Toast title="Готово" message="Олег принял ваш обмен" />)

    expect(screen.getByText('Готово')).toBeInTheDocument()
    expect(screen.getByText('Олег принял ваш обмен')).toBeInTheDocument()
  })

  it.each([
    ['success', 'status'],
    ['info', 'status'],
    ['error', 'alert'],
  ] as const)('тип %s получает role=%s и отражается в data-type', (type, role) => {
    render(<Toast type={type} message="Текст" />)

    const toast = screen.getByRole(role)
    expect(toast).toHaveAttribute('data-type', type)
  })

  it('связывает уведомление с заголовком и текстом через aria', () => {
    render(<Toast title="Заголовок" message="Описание" />)

    const toast = screen.getByRole('status')
    expect(toast).toHaveAccessibleName('Заголовок')
    expect(toast).toHaveAccessibleDescription('Описание')
  })

  it('закрывается вручную по кнопке', () => {
    const onClose = vi.fn()
    render(<Toast message="Текст" onClose={onClose} />)

    fireEvent.click(screen.getByRole('button', { name: 'Закрыть уведомление' }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('не показывает кнопку закрытия при closable=false', () => {
    render(<Toast message="Текст" closable={false} />)

    expect(screen.queryByRole('button', { name: 'Закрыть уведомление' })).not.toBeInTheDocument()
  })

  it('закрывается автоматически по таймеру', () => {
    const onClose = vi.fn()
    render(<Toast message="Текст" duration={3000} onClose={onClose} />)

    act(() => {
      vi.advanceTimersByTime(2999)
    })
    expect(onClose).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('не закрывается автоматически при duration=0', () => {
    const onClose = vi.fn()
    render(<Toast message="Текст" duration={0} onClose={onClose} />)

    act(() => {
      vi.advanceTimersByTime(60000)
    })

    expect(onClose).not.toHaveBeenCalled()
  })

  it('очищает таймер при размонтировании', () => {
    const onClose = vi.fn()
    const { unmount } = render(<Toast message="Текст" duration={3000} onClose={onClose} />)

    unmount()
    act(() => {
      vi.advanceTimersByTime(5000)
    })

    expect(onClose).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('не сбрасывает таймер при перерисовке с новым onClose', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { rerender } = render(<Toast message="Текст" duration={3000} onClose={first} />)

    act(() => {
      vi.advanceTimersByTime(2000)
    })
    rerender(<Toast message="Текст" duration={3000} onClose={second} />)
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('показывает необязательную кнопку действия', () => {
    const onClick = vi.fn()
    render(<Toast message="Текст" action={{ label: 'Перейти', onClick }} />)

    fireEvent.click(screen.getByRole('button', { name: 'Перейти' }))

    expect(onClick).toHaveBeenCalledTimes(1)
  })
})

describe('ToastContainer', () => {
  it('отображает несколько сообщений и закрывает нужное по id', () => {
    const onClose = vi.fn()
    render(
      <ToastContainer
        toasts={[
          { id: 'a', message: 'Первое', duration: 0 },
          { id: 'b', message: 'Второе', type: 'error', duration: 0 },
        ]}
        onClose={onClose}
      />,
    )

    expect(screen.getByText('Первое')).toBeInTheDocument()
    expect(screen.getByText('Второе')).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: 'Закрыть уведомление' })[1])

    expect(onClose).toHaveBeenCalledWith('b')
  })
})

describe('ToastProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function Trigger() {
    const { showToast } = useToast()
    return (
      <>
        <button onClick={() => showToast({ message: 'Первое', duration: 1000 })}>one</button>
        <button onClick={() => showToast({ message: 'Второе', duration: 3000 })}>two</button>
      </>
    )
  }

  it('показывает несколько сообщений и закрывает каждое по своему таймеру', () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    )

    fireEvent.click(screen.getByText('one'))
    fireEvent.click(screen.getByText('two'))
    expect(screen.getByText('Первое')).toBeInTheDocument()
    expect(screen.getByText('Второе')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.queryByText('Первое')).not.toBeInTheDocument()
    expect(screen.getByText('Второе')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.queryByText('Второе')).not.toBeInTheDocument()
  })

  it('useToast бросает ошибку вне провайдера', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() => render(<Trigger />)).toThrow('ToastProvider')

    spy.mockRestore()
  })
})
