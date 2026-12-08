'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Copy, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { fetchRentalPhoneList } from '@/lib/api/adminLocker';
import type { PhoneListScope, RentalPhoneListResponse } from '@/lib/types/locker';

const EXPIRING_DAYS = 7;

const SCOPE_OPTIONS: { value: PhoneListScope; label: string }[] = [
  { value: 'ACTIVE', label: '반납 전 전체' },
  { value: 'EXPIRING', label: `만료 임박 (${EXPIRING_DAYS}일)` },
];

export function RentalPhoneList() {
  const [scope, setScope] = useState<PhoneListScope>('ACTIVE');
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<RentalPhoneListResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    fetchRentalPhoneList(scope, EXPIRING_DAYS)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch(() => {
        if (!cancelled) setError('전화번호 목록을 불러오지 못했습니다.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [scope, reloadKey]);

  const recipients = data?.recipients ?? [];
  const invalid = data?.invalid ?? [];

  const handleCopy = async () => {
    if (recipients.length === 0) return;
    const text = recipients.map((r) => r.phone).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${recipients.length}건을 복사했습니다.`);
    } catch {
      toast.error('복사에 실패했습니다. 표를 드래그해서 복사해주세요.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-lg border border-white/10 bg-white/5 p-1">
          {SCOPE_OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => setScope(option.value)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                scope === option.value
                  ? 'bg-navy-700 text-white shadow'
                  : 'text-white/50 hover:text-white/80'
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={isLoading}
            aria-label="새로고침"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
          </Button>
          <Button size="sm" onClick={handleCopy} disabled={isLoading || recipients.length === 0}>
            <Copy className="h-3.5 w-3.5" />
            전체 복사
          </Button>
        </div>
      </div>

      {error ? (
        <p className="py-8 text-center text-sm text-red-300">{error}</p>
      ) : isLoading && !data ? (
        <p className="py-8 text-center text-sm text-white/40">불러오는 중...</p>
      ) : recipients.length === 0 ? (
        <p className="py-8 text-center text-sm text-white/40">
          {scope === 'ACTIVE' ? '반납 전 대여가 없습니다.' : '만료 임박 대여가 없습니다.'}
        </p>
      ) : (
        <>
          <p className="text-xs text-white/50">
            총 {recipients.length}건 · 전화번호를 위아래로 드래그하면 번호만 한 줄씩 복사돼요.
          </p>
          <div className="overflow-hidden rounded-xl border border-white/10">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/5 text-white/50">
                  <th className="w-24 select-none px-4 py-2 font-medium">사물함</th>
                  <th className="w-40 select-none px-4 py-2 font-medium">이름</th>
                  <th className="px-4 py-2 font-medium">전화번호</th>
                </tr>
              </thead>
              <tbody>
                {recipients.map((recipient) => (
                  <tr
                    key={recipient.phone}
                    className="border-b border-white/5 text-white/90 last:border-0"
                  >
                    <td className="select-none px-4 py-2 tabular-nums">{recipient.lockerNumber}</td>
                    <td className="select-none px-4 py-2">{recipient.name}</td>
                    <td className="px-4 py-2 tabular-nums">{recipient.phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {invalid.length > 0 && (
        <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3">
          <p className="text-sm font-bold text-amber-200">
            확인 필요 ({invalid.length}건) · 전화번호 형식이 올바르지 않아 목록에서 제외됐어요
          </p>
          <ul className="mt-2 space-y-1 text-sm text-amber-100/90">
            {invalid.map((item) => (
              <li key={`${item.lockerNumber}-${item.rawPhone}`}>
                {item.lockerNumber}번 사물함 · {item.name} · {item.rawPhone}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
