import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import App from '../src/App';

describe('App', () => {
  it('renders YearLens heading, skip link, and main landmark', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'YearLens' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main',
    );
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<App />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
