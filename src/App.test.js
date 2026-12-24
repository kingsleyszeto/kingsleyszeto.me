/* eslint-env jest */
/* eslint-disable react/jsx-filename-extension */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

jest.mock('./components/helper');

test('switches to bilingual HK signs and preserves portfolio links in every city', () => {
  const scroll = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
  const originalObserver = window.ResizeObserver;
  const disconnect = jest.fn();
  window.ResizeObserver = jest.fn(() => ({ observe: jest.fn(), disconnect }));
  const links = () => screen.getAllByRole('link').map((link) => link.href);
  const city = (name) => screen.getByRole('button', { name });

  try {
    render(<App />);
    expect(city('SF')).toHaveAttribute('aria-pressed', 'true');
    const originalLinks = links();
    fireEvent.click(city('HK'));
    expect(city('HK')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('黃大仙')).toHaveAttribute('lang', 'zh-HK');
    expect(screen.getByRole('heading', { name: 'Kingsley Szeto' })).toBeInTheDocument();
    expect(screen.queryByText(/under construction/i)).not.toBeInTheDocument();
    expect(screen.getByText('中環')).toHaveAttribute('lang', 'zh-HK');
    expect(screen.getByRole('link', { name: /Shau Kei Wan.*UC Irvine/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sai Ying Pun.*Rippling/ })).toHaveAttribute('href', 'https://www.rippling.com');
    expect(screen.getByRole('link', { name: /Admiralty.*Coinbase - Risk/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Po Lam.*Policygenius/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Mong Kok.*HackNY/ })).toBeInTheDocument();
    expect(screen.getByText('Mei Foo')).toBeInTheDocument();
    const markers = [...document.querySelectorAll('.mtr-map [data-stop]')];
    const transfers = (dimension) => markers
      .filter((marker) => Number(marker.getAttribute(dimension)) > 20)
      .map((marker) => marker.dataset.stop);
    expect(markers).toHaveLength(12);
    expect(transfers('width')).toEqual(['ADM', 'CEN', 'MOK']);
    expect(transfers('height')).toEqual(['KOT', 'MEF']);
    expect(document.querySelector('#east-rail-kot')).toHaveAttribute('stroke', '#53b7e8');
    expect(links()).toEqual(originalLinks);

    fireEvent.click(city('NY'));
    expect(scroll).toHaveBeenLastCalledWith({ top: 0, behavior: 'instant' });
    expect(disconnect).toHaveBeenCalled();
    expect(screen.queryByText('中環')).not.toBeInTheDocument();
    expect(screen.queryByText('Wong Tai Sin')).not.toBeInTheDocument();
    expect(links()).toEqual(originalLinks);
  } finally {
    window.ResizeObserver = originalObserver;
    scroll.mockRestore();
  }
});
