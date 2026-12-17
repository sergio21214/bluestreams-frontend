import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  SectionTitle,
  Select,
  Spinner,
  StatCard,
  TextInput,
  cx
} from './ui';

describe('admin ui components', () => {
  it('joins truthy class names', () => {
    expect(cx('one', false, null, undefined, 'two')).toBe('one two');
  });

  it('renders layout and typography primitives', () => {
    const { container } = render(
      <Card className="custom">
        <SectionTitle
          title="Title"
          subtitle="Subtitle"
          action={<span>Action</span>}
        />
        <StatCard
          label="Total"
          value={12}
          hint="All items"
          tone="green"
        />
        <Badge tone="red">Bad</Badge>
        <Spinner label="Loading..." />
        <EmptyState title="Empty" description="Nothing here" />
      </Card>
    );

    expect(screen.getByText('Title')).toBeInTheDocument();
    expect(screen.getByText('Subtitle')).toBeInTheDocument();
    expect(screen.getByText('Action')).toBeInTheDocument();
    expect(screen.getByText('Total')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('All items')).toBeInTheDocument();
    expect(screen.getByText('Bad')).toBeInTheDocument();
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.getByText('Empty')).toBeInTheDocument();
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    expect(container.querySelector('.custom')).toBeInTheDocument();
  });

  it('handles buttons with variants and clicks', () => {
    const onClick = vi.fn();

    render(
      <Button variant="danger" className="extra" onClick={onClick}>
        Delete
      </Button>
    );

    const button = screen.getByRole('button', { name: 'Delete' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button.className).toContain('extra');

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders form fields and native controls', () => {
    render(
      <>
        <Field label="Name" hint="Required">
          <TextInput placeholder="Your name" className="input-extra" />
        </Field>
        <Field label="Role">
          <Select defaultValue="USER" aria-label="Role select">
            <option value="USER">User</option>
            <option value="ADMIN">Admin</option>
          </Select>
        </Field>
        <Alert tone="success">Saved</Alert>
        <Alert>Info</Alert>
      </>
    );

    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Required')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Your name').className).toContain(
      'input-extra'
    );
    expect(screen.getByLabelText('Role select')).toHaveValue('USER');
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.getByText('Info')).toBeInTheDocument();
  });

  it('renders modal content and closes it', () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Modal
        open={false}
        title="Hidden"
        onClose={onClose}
      >
        Body
      </Modal>
    );

    expect(screen.queryByText('Hidden')).not.toBeInTheDocument();

    rerender(
      <Modal
        open
        title="Visible"
        onClose={onClose}
        footer={<span>Footer</span>}
      >
        Body
      </Modal>
    );

    expect(screen.getByText('Visible')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
    expect(screen.getByText('Footer')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
