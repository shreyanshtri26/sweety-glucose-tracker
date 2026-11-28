import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ReadingForm from './ReadingForm';

describe('ReadingForm', () => {
  it('shows error when glucose value is empty', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ReadingForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows error when glucose value is out of range (40-600)', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ReadingForm onSubmit={onSubmit} />);

    const valueInput = screen.getByLabelText(/glucose/i);
    await user.type(valueInput, '30');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Value must be between 40 and 600 mg/dl.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows error when date is in the future', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ReadingForm onSubmit={onSubmit} />);

    const dateInput = screen.getByLabelText(/date/i);
    await user.clear(dateInput);
    await user.type(dateInput, '2099-12-31');
    await user.type(screen.getByLabelText(/glucose/i), '120');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid reading and displays server duplicate-slot error if rejected', async () => {
    const user = userEvent.setup();
    const onSubmit = vi
      .fn()
      .mockRejectedValueOnce(new Error('You already have an After lunch reading for this date.'));

    render(<ReadingForm onSubmit={onSubmit} />);

    await user.selectOptions(screen.getByLabelText(/time slot/i), 'After lunch');
    await user.type(screen.getByLabelText(/glucose/i), '145');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
  });
});
