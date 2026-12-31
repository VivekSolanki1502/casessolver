import React from 'react';
import { Bell } from 'lucide-react';

interface Props {
  count?: number;
  onClick?: () => void;
}

export const NotificationBell: React.FC<Props> = ({ count = 0, onClick }) => {
  return (
    <button
      onClick={onClick}
      className="relative p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
    >
      <Bell className="w-4 h-4 text-sky-400" />
      {count > 0 && (
        <span className="absolute -top-1 -right-1 px-1.5 py-0.5 text-[10px] font-bold bg-sky-500 text-white rounded-full">
          {count}
        </span>
      )}
    </button>
  );
};
