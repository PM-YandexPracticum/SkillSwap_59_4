import { render, screen } from '@testing-library/react';
import { Footer } from './Footer';

describe('Footer', () => {
  it('отображает логотип SkillSwap', () => {
    render(<Footer />);
    expect(screen.getByAltText('SkillSwap Logo')).toBeInTheDocument();
    expect(screen.getByText('SkillSwap')).toBeInTheDocument();
  });

  it('отображает все ссылки в подвале', () => {
    render(<Footer />);

    const linkTexts = [
      'О проекте',
      'Все навыки',
      'Контакты',
      'Блог',
      'Политика конфиденциальности',
      'Пользовательское соглашение'
    ];

    linkTexts.forEach(text => {
      expect(screen.getByRole('link', { name: text })).toBeInTheDocument();
    });
  });
});