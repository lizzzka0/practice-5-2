
import { afterEach, describe, expect, it, vi } from 'vitest';
import { initApp } from '../src/loading';
import type { AsyncState, BookSource } from '../src/loading';
import type { Book } from '../src/task1-types';
import { createTemporaryMessage } from '../src/temporary-message';

const book: Book = { id: 'b-1', title: 'Дюна', authors: ['Фрэнк Герберт'] };

describe('Асинхронная загрузка', () => {
  // Образец: проверка результата и взаимодействия с зависимостью.
  it('при успешной загрузке обращается к источнику один раз', async () => {
    const states: AsyncState<Book[]>[] = [];
    const source: BookSource = { load: vi.fn(async () => [book]) };

    await initApp(source, state => states.push(state));

    expect(source.load).toHaveBeenCalledTimes(1);
    expect(states).toEqual([
      { status: 'loading' },
      { status: 'success', data: [book] },
    ]);
  });

  // Задание 1: самостоятельный тест по требованиям README.
  it('повторно загружает книги только после явного запуска', async () => {
    const states: AsyncState<Book[]>[] = [];

    const load = vi.fn<() => Promise<Book[]>>()
      .mockRejectedValueOnce(new Error('Источник недоступен'))
      .mockResolvedValueOnce([book]);

    const source: BookSource = { load };

    // Первая попытка загрузки
    await expect(
      initApp(source, state => states.push(state))
    ).resolves.toBeUndefined();

    expect(load).toHaveBeenCalledTimes(1);

    expect(states).toEqual([
      { status: 'loading' },
      {
        status: 'error',
        message: 'Сбой сети. Не удалось загрузить книги.',
      },
    ]);

    // Повторная попытка загрузки
    await expect(
      initApp(source, state => states.push(state))
    ).resolves.toBeUndefined();

    expect(load).toHaveBeenCalledTimes(2);

    expect(states).toEqual([
      { status: 'loading' },
      {
        status: 'error',
        message: 'Сбой сети. Не удалось загрузить книги.',
      },
      { status: 'loading' },
      { status: 'success', data: [book] },
    ]);
  });
});

describe('Временное сообщение', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // Образец: синхронный обработчик таймера, виртуальное время.
  it('показывает сообщение сразу и очищает его через заданный интервал', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1000, text => texts.push(text));

    message.show(new Error('Ошибка A'));
    expect(texts).toEqual(['Ошибка A']);

    vi.advanceTimersByTime(1000);
    expect(texts).toEqual(['Ошибка A', '']);
  });

  // Задание 2: добавьте собственные тесты, руководствуясь контрактом README.
  // Не меняйте тесты-образцы. Сначала запускайте свои тесты на исходном модуле.

  // T2
  it('сохраняет сообщение до истечения заданного интервала', () => {
    vi.useFakeTimers();

    const texts: string[] = [];
    const message = createTemporaryMessage(3000, text => texts.push(text));

    message.show(new Error('Ошибка загрузки'));

    expect(texts).toEqual(['Ошибка загрузки']);

    vi.advanceTimersByTime(2999);
    expect(texts).toEqual(['Ошибка загрузки']);

    vi.advanceTimersByTime(1);
    expect(texts).toEqual(['Ошибка загрузки', '']);
  });

  // T3
  it('предоставляет новому сообщению полный интервал отображения', () => {
    vi.useFakeTimers();

    const texts: string[] = [];
    const message = createTemporaryMessage(3000, text => texts.push(text));

    message.show(new Error('Первая ошибка'));

    vi.advanceTimersByTime(2000);

    message.show(new Error('Вторая ошибка'));

    expect(texts).toEqual(['Первая ошибка', 'Вторая ошибка']);

    vi.advanceTimersByTime(1000);

    expect(texts).toEqual(['Первая ошибка', 'Вторая ошибка']);

    vi.advanceTimersByTime(1999);

    expect(texts).toEqual(['Первая ошибка', 'Вторая ошибка']);

    vi.advanceTimersByTime(1);

    expect(texts).toEqual(['Первая ошибка', 'Вторая ошибка', '']);
  });

  // T4
  it('показывает стандартное сообщение для неизвестной ошибки', () => {
    vi.useFakeTimers();

    const texts: string[] = [];
    const message = createTemporaryMessage(3000, text => texts.push(text));

    message.show('Ошибка без объекта Error');

    expect(texts).toEqual(['Неизвестная ошибка']);
  });

  // T5
  it('очищает сообщение вручную и отменяет запланированный таймер', () => {
    vi.useFakeTimers();

    const texts: string[] = [];
    const message = createTemporaryMessage(3000, text => texts.push(text));

    message.show(new Error('Ошибка сохранения'));

    expect(texts).toEqual(['Ошибка сохранения']);

    vi.advanceTimersByTime(1000);

    message.clear();

    expect(texts).toEqual(['Ошибка сохранения', '']);

    vi.advanceTimersByTime(3000);

    expect(texts).toEqual(['Ошибка сохранения', '']);
  });
});
