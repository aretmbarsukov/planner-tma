import { BottomSheet } from './BottomSheet';
import { Button } from './Button';

export interface SheetAction {
  label: string;
  onSelect: () => void;
  destructive?: boolean;
}

interface Props {
  open: boolean;
  title?: string;
  actions: SheetAction[];
  onClose: () => void;
}

export function ActionSheet({ open, title, actions, onClose }: Props) {
  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      <div className="flex flex-col gap-2">
        {actions.map((a) => (
          <Button
            key={a.label}
            variant={a.destructive ? 'danger' : 'secondary'}
            onClick={() => {
              a.onSelect();
              onClose();
            }}
          >
            {a.label}
          </Button>
        ))}
        <Button variant="secondary" className="mt-1" onClick={onClose}>
          Скасувати
        </Button>
      </div>
    </BottomSheet>
  );
}
