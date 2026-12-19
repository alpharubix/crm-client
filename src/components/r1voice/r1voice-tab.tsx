import { useEffect, useState, useMemo } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import {
  PhoneOutgoing,
  PhoneIncoming,
  PhoneMissed,
  Search,
  RotateCw,
  Copy,
  Check,
  Building2,
  Headphones,
  Volume2,
  Calendar as CalendarIcon,
  RotateCcw,
  X,
  Play,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DatePicker } from '@/components/ui/date-picker';
import { format, addDays, subDays, startOfWeek, startOfMonth } from 'date-fns';
import Pagination from '@/components/shared/pagination';
import { ENV } from '@/conf';
import { formatToIST } from '@/lib/date-utils';
import users from '@/utils/users.json';

type PeriodPresetId =
  | 'ALL'
  | 'TODAY'
  | 'YESTERDAY'
  | 'THIS_WEEK'
  | 'THIS_MONTH'
  | 'LAST_30_DAYS'
  | 'CUSTOM';

const PERIOD_PRESETS: { id: PeriodPresetId; label: string }[] = [
  { id: 'ALL', label: 'All Time' },
  { id: 'TODAY', label: 'Today' },
  { id: 'YESTERDAY', label: 'Yesterday' },
  { id: 'THIS_WEEK', label: 'This Week' },
  { id: 'THIS_MONTH', label: 'This Month' },
  { id: 'LAST_30_DAYS', label: 'Last 30 Days' },
];

export interface R1VoiceRecordingItem {
  id: string;
  user_id: string;
  account_id: string | null;
  account_name: string | null;
  recording_path: string;
  from_phone: string | null;
  to_phone: string | null;
  call_type: string;
  call_created_time: string;
  call_duration: string;
  service_provider: string;
}

interface R1VoiceRecordingsResponse {
  data: R1VoiceRecordingItem[];
  page_info: {
    total_call_recordings: number;
    total_pages: number;
    current_page: number;
  };
}

const API_BASE = `${ENV.VITE_BACKEND_BASE_URL}/call-recording`;

function formatDuration(secStr?: string | number): string {
  const totalSec = parseInt(String(secStr || '0'), 10);
  if (isNaN(totalSec) || totalSec <= 0) return '0s';
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

function formatPhone(phoneStr?: string | null): string {
  if (!phoneStr) return '—';
  const clean = String(phoneStr).trim();
  if (clean.length === 12 && clean.startsWith('91')) {
    return `+91 ${clean.slice(2, 7)} ${clean.slice(7)}`;
  }
  if (clean.length === 10) {
    return `${clean.slice(0, 5)} ${clean.slice(5)}`;
  }
  return clean;
}

// Server expects dd-MM-yyyy; input is yyyy-MM-dd from the date picker
function toServerDate(yyyyMmDd: string, addDay = 0): string {
  const d = new Date(`${yyyyMmDd}T00:00:00`);
  return format(addDay ? addDays(d, addDay) : d, 'dd-MM-yyyy');
}

export default function R1VoiceRecordsTab() {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);
  const [searchInput, setSearchInput] = useState<string>('');
  const [appliedSearch, setAppliedSearch] = useState<string>('');
  const [callTypeFilter, setCallTypeFilter] = useState<string>('all');
  const [providerFilter, setProviderFilter] = useState<string>('');
  const [userFilter, setUserFilter] = useState<string>('all');
  const userOptions = useMemo(
    () =>
      Object.entries(users as Record<string, string>)
        .map(([id, name]) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [],
  );
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [activePreset, setActivePreset] = useState<PeriodPresetId>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Playback state
  const [activeItem, setActiveItem] = useState<R1VoiceRecordingItem | null>(
    null,
  );
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useQuery<R1VoiceRecordingsResponse>({
      queryKey: [
        'r1voice-call-recordings',
        currentPage,
        pageSize,
        appliedSearch,
        callTypeFilter,
        providerFilter,
        userFilter,
        fromDate,
        toDate,
      ],
      queryFn: async () => {
        const params = new URLSearchParams({
          page: String(currentPage),
          limit: String(pageSize),
        });
        if (appliedSearch.trim()) params.append('account_name', appliedSearch.trim());
        if (callTypeFilter !== 'all') params.append('call_type', callTypeFilter);
        if (userFilter !== 'all') params.append('user_id', userFilter);
        if (providerFilter.trim())
          params.append('service_provider', providerFilter.trim());
        if (fromDate) params.append('from_period', toServerDate(fromDate));
        // Server compares <= midnight of this date, so add a day to include the whole end date
        if (toDate) params.append('to_period', toServerDate(toDate, 1));

        const res = await fetch(`${API_BASE}/?${params.toString()}`, {
          credentials: 'include',
        });
        if (res.status === 403) {
          throw new Error('You do not have permission to view call recordings');
        }
        if (!res.ok) {
          throw new Error(`Failed to load call recordings (${res.status})`);
        }
        return res.json();
      },
      placeholderData: keepPreviousData,
    });

  const recordings = data?.data || [];
  const pagination = {
    total: data?.page_info?.total_call_recordings ?? 0,
    page: data?.page_info?.current_page ?? currentPage,
    totalPages: data?.page_info?.total_pages || 1,
  };

  const matchedAccountsCount = useMemo(
    () => recordings.filter((r) => Boolean(r.account_id && r.account_name)).length,
    [recordings],
  );

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setCurrentPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setAppliedSearch('');
    setCurrentPage(1);
  };

  const applyPreset = (presetId: PeriodPresetId) => {
    setActivePreset(presetId);
    setCurrentPage(1);
    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');
    switch (presetId) {
      case 'ALL':
        setFromDate('');
        setToDate('');
        break;
      case 'TODAY':
        setFromDate(todayStr);
        setToDate(todayStr);
        break;
      case 'YESTERDAY': {
        const y = format(subDays(now, 1), 'yyyy-MM-dd');
        setFromDate(y);
        setToDate(y);
        break;
      }
      case 'THIS_WEEK':
        setFromDate(format(startOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd'));
        setToDate(todayStr);
        break;
      case 'THIS_MONTH':
        setFromDate(format(startOfMonth(now), 'yyyy-MM-dd'));
        setToDate(todayStr);
        break;
      case 'LAST_30_DAYS':
        setFromDate(format(subDays(now, 30), 'yyyy-MM-dd'));
        setToDate(todayStr);
        break;
      default:
        break;
    }
  };

  const handleClearPeriod = () => {
    setFromDate('');
    setToDate('');
    setActivePreset('ALL');
    setCurrentPage(1);
  };

  const handleResetAllFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setCallTypeFilter('all');
    setProviderFilter('');
    setUserFilter('all');
    handleClearPeriod();
  };

  const hasActiveFilters = Boolean(
    appliedSearch ||
      searchInput.trim() ||
      callTypeFilter !== 'all' ||
      providerFilter.trim() ||
      userFilter !== 'all' ||
      fromDate ||
      toDate,
  );

  const handleCopyPhone = (phone: string, id: string) => {
    navigator.clipboard.writeText(phone.slice(-10));
    setCopiedId(id);
    toast.success(`Copied phone number ${phone}`);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
  };

  // Load the audio for the selected recording (requires auth, so fetch as blob)
  useEffect(() => {
    if (!activeItem) return;
    const controller = new AbortController();
    let objectUrl: string | null = null;
    setAudioLoading(true);
    setAudioError(null);
    setAudioUrl(null);

    (async () => {
      try {
        const res = await fetch(`${API_BASE}/file`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recording_id: activeItem.id,
            recording_path: activeItem.recording_path,
          }),
          signal: controller.signal,
        });
        if (res.status === 204) throw new Error('Recording file not found');
        if (!res.ok) throw new Error(`Failed to load recording (${res.status})`);
        const blob = await res.blob();
        objectUrl = URL.createObjectURL(blob);
        setAudioUrl(objectUrl);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setAudioError(err instanceof Error ? err.message : 'Failed to load recording');
      } finally {
        if (!controller.signal.aborted) setAudioLoading(false);
      }
    })();

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [activeItem]);

  return (
    <TooltipProvider>
      <div className='flex-1 min-h-0 flex flex-col overflow-hidden'>
        {/* Header */}
        <div className='bg-background border-b border-border/60 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 shadow-2xs'>
          <div className='flex items-center gap-3'>
            <div className='h-10 w-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-2xs border border-blue-500/20'>
              <Headphones className='h-5 w-5' />
            </div>
            <div>
              <h1 className='text-xl font-bold text-foreground tracking-tight'>
                R1Voice Call Recordings
              </h1>
              <p className='text-xs text-muted-foreground mt-0.5'>
                Call recordings synced from R1Voice, mapped with system accounts
              </p>
            </div>
          </div>

          <div className='flex items-center gap-3 self-end sm:self-auto'>
            <div className='flex items-center gap-3 bg-muted/40 border border-border/50 rounded-xl px-3.5 py-1.5 shadow-2xs'>
              <div className='flex flex-col text-right'>
                <span className='text-[10px] font-semibold text-muted-foreground uppercase tracking-wider'>
                  Total Calls
                </span>
                <span className='text-base font-bold text-foreground leading-none mt-0.5'>
                  {isLoading ? (
                    <Skeleton className='h-4 w-12 rounded' />
                  ) : (
                    pagination.total.toLocaleString()
                  )}
                </span>
              </div>
            </div>

            <div className='hidden md:flex items-center gap-3 bg-muted/40 border border-border/50 rounded-xl px-3.5 py-1.5 shadow-2xs'>
              <div className='flex flex-col text-right'>
                <span className='text-[10px] font-semibold text-muted-foreground uppercase tracking-wider'>
                  Mapped on Page
                </span>
                <span className='text-base font-bold text-emerald-600 dark:text-emerald-400 leading-none mt-0.5'>
                  {isLoading ? (
                    <Skeleton className='h-4 w-10 rounded' />
                  ) : (
                    `${matchedAccountsCount} / ${recordings.length}`
                  )}
                </span>
              </div>
            </div>

            <Button
              variant='outline'
              size='icon'
              onClick={() => refetch()}
              disabled={isLoading || isFetching}
              title='Refresh call recordings'
              className='h-9 w-9 rounded-lg border-border/60 text-muted-foreground hover:text-foreground cursor-pointer shadow-2xs'
            >
              <RotateCw
                className={`h-4 w-4 ${isFetching ? 'animate-spin text-blue-600' : ''}`}
              />
            </Button>
          </div>
        </div>

        {/* Toolbar & Table */}
        <div className='flex-1 min-h-0 flex flex-col overflow-hidden p-4 sm:p-6 gap-3.5'>
          <div className='bg-background rounded-xl border border-border/60 p-3 flex flex-col gap-3 shadow-2xs shrink-0'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <form
                onSubmit={handleSearchSubmit}
                className='flex items-center gap-2 flex-1 min-w-[280px] max-w-lg'
              >
                <div className='relative w-full'>
                  <Search className='absolute left-3 top-2.5 h-4 w-4 text-muted-foreground' />
                  <Input
                    placeholder='Search by account name...'
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className='pl-9 pr-8 h-9 text-xs rounded-lg bg-background'
                  />
                  {searchInput && (
                    <button
                      type='button'
                      onClick={handleClearSearch}
                      className='absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground'
                    >
                      <X className='h-4 w-4' />
                    </button>
                  )}
                </div>
                <Button
                  type='submit'
                  size='sm'
                  className='h-9 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-3.5 gap-1.5 cursor-pointer font-medium shadow-2xs'
                >
                  <Search className='h-3.5 w-3.5' /> Search
                </Button>
              </form>

              <div className='flex items-center gap-2.5 flex-wrap'>
                <div className='flex items-center gap-1.5'>
                  <span className='text-xs text-muted-foreground whitespace-nowrap font-medium'>
                    User:
                  </span>
                  <Select
                    value={userFilter}
                    onValueChange={(val) => {
                      setUserFilter(val);
                      setCurrentPage(1);
                    }}
                  >
                    <SelectTrigger className='h-9 text-xs w-[160px] rounded-lg bg-background'>
                      <SelectValue placeholder='All Users' />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='all'>All Users</SelectItem>
                      {userOptions.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* <div className='flex items-center gap-1.5'>
                  <span className='text-xs text-muted-foreground whitespace-nowrap font-medium'>
                    Provider:
                  </span>
                  <Input
                    placeholder='Any'
                    value={providerFilter}
                    onChange={(e) => {
                      setProviderFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className='h-9 text-xs w-[120px] rounded-lg bg-background'
                  />
                </div> */}

                <div className='flex items-center gap-1.5'>
                  <span className='text-xs text-muted-foreground whitespace-nowrap font-medium'>
                    Call Type:
                  </span>
                  <Select
                    value={callTypeFilter}
                    onValueChange={(val) => {
                      setCallTypeFilter(val);
                      setCurrentPage(1);
                    }}
                  >
                    <SelectTrigger className='h-9 text-xs w-[140px] rounded-lg bg-background'>
                      <SelectValue placeholder='All Types' />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='all'>All Types</SelectItem>
                      <SelectItem value='outgoing'>Outgoing Calls</SelectItem>
                      <SelectItem value='incoming'>Incoming Calls</SelectItem>
                      <SelectItem value='missed'>Missed Calls</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className='flex items-center gap-1.5'>
                  <span className='text-xs text-muted-foreground whitespace-nowrap font-medium'>
                    Show:
                  </span>
                  <Select
                    value={String(pageSize)}
                    onValueChange={(val) => {
                      setPageSize(Number(val));
                      setCurrentPage(1);
                    }}
                  >
                    <SelectTrigger className='h-9 text-xs w-[90px] rounded-lg bg-background'>
                      <SelectValue placeholder='20' />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='10'>10 / page</SelectItem>
                      <SelectItem value='20'>20 / page</SelectItem>
                      <SelectItem value='50'>50 / page</SelectItem>
                      <SelectItem value='100'>100 / page</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {hasActiveFilters && (
                  <Button
                    variant='ghost'
                    size='sm'
                    onClick={handleResetAllFilters}
                    className='h-9 px-2.5 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer shrink-0'
                    title='Reset all filters'
                  >
                    <RotateCcw className='w-3.5 h-3.5 mr-1' /> Reset
                  </Button>
                )}
              </div>
            </div>

            {/* Period */}
            <div className='pt-2.5 border-t border-border/60 flex flex-col xl:flex-row xl:items-center justify-between gap-3'>
              <div className='flex items-center gap-2.5 flex-wrap'>
                <div className='flex items-center gap-1.5 text-foreground mr-1'>
                  <CalendarIcon className='w-3.5 h-3.5 text-blue-600 shrink-0' />
                  <span className='text-xs font-semibold'>Period:</span>
                </div>
                <div className='flex items-center gap-1.5'>
                  <span className='text-[11px] font-medium text-muted-foreground'>
                    From
                  </span>
                  <div className='w-32 sm:w-34'>
                    <DatePicker
                      value={fromDate}
                      onChange={(v) => {
                        setFromDate(v);
                        setActivePreset('CUSTOM');
                        setCurrentPage(1);
                      }}
                      placeholder='From date'
                      className='h-8 text-xs'
                    />
                  </div>
                </div>
                <div className='flex items-center gap-1.5'>
                  <span className='text-[11px] font-medium text-muted-foreground'>
                    To
                  </span>
                  <div className='w-32 sm:w-34'>
                    <DatePicker
                      value={toDate}
                      onChange={(v) => {
                        setToDate(v);
                        setActivePreset('CUSTOM');
                        setCurrentPage(1);
                      }}
                      placeholder='To date'
                      className='h-8 text-xs'
                    />
                  </div>
                </div>
                {(fromDate || toDate) && (
                  <button
                    type='button'
                    onClick={handleClearPeriod}
                    className='p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted text-xs transition-colors'
                    title='Clear date filter'
                  >
                    <X className='w-3.5 h-3.5' />
                  </button>
                )}
              </div>

              <div className='flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0'>
                {PERIOD_PRESETS.map((preset) => {
                  const isSelected =
                    activePreset === preset.id &&
                    (preset.id === 'ALL'
                      ? !fromDate && !toDate
                      : Boolean(fromDate || toDate));
                  return (
                    <button
                      key={preset.id}
                      type='button'
                      onClick={() => applyPreset(preset.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                        isSelected
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Table */}
          <div className='flex-1 min-h-0 bg-background rounded-xl border border-border/60 shadow-2xs overflow-hidden flex flex-col'>
            <div className='flex-1 min-h-0 overflow-auto'>
              <Table>
                <TableHeader className='bg-muted/40 sticky top-0 z-10 border-b border-border/60 shadow-xs'>
                  <TableRow className='hover:bg-transparent'>
                    <TableHead className='w-[48px] text-center'>#</TableHead>
                    <TableHead className='min-w-[190px]'>
                      Account Name (Our System)
                    </TableHead>
                    <TableHead className='min-w-[90px]'>User Name</TableHead>
                    <TableHead className='min-w-[150px]'>To Phone</TableHead>
                    <TableHead className='min-w-[150px]'>From Phone</TableHead>
                    <TableHead className='min-w-[130px]'>Call Type</TableHead>
                    <TableHead className='min-w-[150px] text-center'>
                      Duration & Audio
                    </TableHead>
                    <TableHead className='min-w-[110px]'>Provider</TableHead>
                    <TableHead className='min-w-[190px]'>Call Time</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 8 }).map((_, idx) => (
                      <TableRow key={`skeleton-${idx}`}>
                        {Array.from({ length: 9 }).map((__, c) => (
                          <TableCell key={c}>
                            <Skeleton className='h-4 w-24 rounded' />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : isError ? (
                    <TableRow>
                      <TableCell colSpan={9} className='h-56 text-center'>
                        <div className='flex flex-col items-center justify-center gap-2'>
                          <p className='text-sm font-medium text-destructive'>
                            Failed to load call recordings.
                          </p>
                          <p className='text-xs text-muted-foreground'>
                            {error instanceof Error
                              ? error.message
                              : 'An unexpected error occurred'}
                          </p>
                          <Button
                            variant='outline'
                            size='sm'
                            onClick={() => refetch()}
                            className='mt-2 text-xs gap-1.5'
                          >
                            <RotateCw className='h-3.5 w-3.5' /> Try Again
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : recordings.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className='h-56 text-center'>
                        <div className='flex flex-col items-center justify-center gap-2'>
                          <div className='h-12 w-12 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground mb-1'>
                            <Headphones className='h-6 w-6' />
                          </div>
                          <p className='text-sm font-medium text-foreground'>
                            No call recordings found
                          </p>
                          <p className='text-xs text-muted-foreground max-w-sm'>
                            {hasActiveFilters
                              ? 'Try adjusting your search or filters.'
                              : 'No R1Voice recordings have been synced yet.'}
                          </p>
                          {hasActiveFilters && (
                            <Button
                              variant='outline'
                              size='sm'
                              onClick={handleResetAllFilters}
                              className='mt-2 text-xs cursor-pointer'
                            >
                              Reset All Filters
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    recordings.map((item, index) => {
                      const rowNumber = (pagination.page - 1) * pageSize + index + 1;
                      const hasAccount = Boolean(item.account_name && item.account_id);
                      const isCopied = copiedId === item.id;
                      const t = (item.call_type || '').toLowerCase();
                      const isMissed = t.includes('miss');
                      const isIncoming = t.includes('inc') || t.includes('rec');

                      return (
                        <TableRow
                          key={item.id || index}
                          className='hover:bg-muted/40 transition-colors group'
                        >
                          <TableCell className='text-center text-xs text-muted-foreground font-mono'>
                            {rowNumber}
                          </TableCell>

                          <TableCell>
                            {hasAccount ? (
                              <button
                                type='button'
                                onClick={() =>
                                  window.open(`/accounts/${item.account_id}`, '_blank')
                                }
                                className='inline-flex items-center gap-1.5 text-left font-medium text-sm text-foreground hover:text-blue-600 dark:hover:text-blue-400 group-hover:underline cursor-pointer transition-colors max-w-[240px] truncate'
                                title={`View CRM Account: ${item.account_name}`}
                              >
                                <Building2 className='h-3.5 w-3.5 shrink-0 text-blue-600/75 dark:text-blue-400/75' />
                                <span className='truncate'>{item.account_name}</span>
                              </button>
                            ) : (
                              <span
                                className='text-muted-foreground/60 text-xs italic select-none'
                                title='No matching CRM account found for this phone number'
                              >
                                —
                              </span>
                            )}
                          </TableCell>

                          <TableCell>
                            <span className='text-xs'>
                              {(users as Record<string, string>)[item.user_id || '—']}
                            </span>
                          </TableCell>

                          <TableCell>
                            <div className='flex items-center gap-1.5'>
                              <a
                                href={`tel:${item.to_phone}`}
                                className='text-xs font-mono font-medium text-foreground hover:text-blue-600 transition-colors'
                              >
                                {formatPhone(item.to_phone)}
                              </a>
                              {item.to_phone && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      type='button'
                                      onClick={() =>
                                        handleCopyPhone(item.to_phone!, item.id)
                                      }
                                      className='h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors cursor-pointer'
                                    >
                                      {isCopied ? (
                                        <Check className='h-3 w-3 text-emerald-600' />
                                      ) : (
                                        <Copy className='h-3 w-3' />
                                      )}
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent side='top' className='text-xs'>
                                    {isCopied ? 'Copied!' : 'Copy phone'}
                                  </TooltipContent>
                                </Tooltip>
                              )}
                            </div>
                          </TableCell>

                          <TableCell>
                            <span className='text-xs font-mono text-muted-foreground'>
                              {formatPhone(item.from_phone)}
                            </span>
                          </TableCell>

                          <TableCell>
                            {isMissed ? (
                              <Badge
                                variant='outline'
                                className='bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800 text-[11px] font-medium gap-1 px-2 py-0.5'
                              >
                                <PhoneMissed className='h-3 w-3' />
                                Missed
                              </Badge>
                            ) : isIncoming ? (
                              <Badge
                                variant='outline'
                                className='bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800 text-[11px] font-medium gap-1 px-2 py-0.5'
                              >
                                <PhoneIncoming className='h-3 w-3' />
                                Incoming
                              </Badge>
                            ) : (
                              <Badge
                                variant='outline'
                                className='bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800 text-[11px] font-medium gap-1 px-2 py-0.5'
                              >
                                <PhoneOutgoing className='h-3 w-3' />
                                Outgoing
                              </Badge>
                            )}
                          </TableCell>

                          <TableCell className='text-center'>
                            <div className='inline-flex items-center justify-center gap-2'>
                              <span className='text-xs font-mono text-muted-foreground'>
                                {formatDuration(item.call_duration)}
                              </span>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    type='button'
                                    onClick={() => setActiveItem(item)}
                                    className='h-7 w-7 rounded-full flex items-center justify-center bg-blue-500/10 text-blue-600 hover:bg-blue-600 hover:text-white transition-colors cursor-pointer'
                                  >
                                    <Play className='h-3.5 w-3.5' />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent side='top' className='text-xs'>
                                  Play recording
                                </TooltipContent>
                              </Tooltip>
                            </div>
                          </TableCell>

                          <TableCell>
                            <span className='text-xs font-medium text-foreground'>
                              {item.service_provider || '—'}
                            </span>
                          </TableCell>

                          <TableCell>
                            <span className='text-xs font-medium text-foreground whitespace-nowrap'>
                              {formatToIST(item.call_created_time)}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            <div className='p-3.5 border-t border-border/60 bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0'>
              <span className='text-xs text-muted-foreground'>
                Showing{' '}
                <span className='font-medium text-foreground'>
                  {recordings.length > 0 ? (pagination.page - 1) * pageSize + 1 : 0}
                </span>{' '}
                to{' '}
                <span className='font-medium text-foreground'>
                  {Math.min(pagination.page * pageSize, pagination.total)}
                </span>{' '}
                of{' '}
                <span className='font-medium text-foreground'>
                  {pagination.total.toLocaleString()}
                </span>{' '}
                call recordings
              </span>
              <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={(p) => setCurrentPage(p)}
              />
            </div>
          </div>
        </div>

        {/* Playback modal */}
        {activeItem && (
          <Dialog
            open
            onOpenChange={(open) => {
              if (!open) setActiveItem(null);
            }}
          >
            <DialogContent className='sm:max-w-md'>
              <DialogHeader>
                <DialogTitle className='flex items-center gap-2 text-base font-semibold'>
                  <Volume2 className='h-5 w-5 text-blue-600' />
                  Call Recording Playback
                </DialogTitle>
              </DialogHeader>

              <div className='flex flex-col gap-4 py-2'>
                <div className='bg-muted/40 rounded-xl p-3 border border-border/60 flex flex-col gap-2 text-xs'>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>Account:</span>
                    <span className='font-medium text-foreground'>
                      {activeItem.account_name || '— (Unlinked)'}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>To:</span>
                    <span className='font-mono font-medium text-foreground'>
                      {activeItem.to_phone || '—'}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>From:</span>
                    <span className='font-mono font-medium text-foreground'>
                      {activeItem.from_phone || '—'}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>Provider:</span>
                    <span className='font-medium text-foreground'>
                      {activeItem.service_provider || '—'}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>Timestamp:</span>
                    <span className='font-medium text-foreground'>
                      {formatToIST(activeItem.call_created_time)}
                    </span>
                  </div>
                </div>

                {audioLoading ? (
                  <div className='flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground'>
                    <Loader2 className='h-4 w-4 animate-spin' /> Loading recording...
                  </div>
                ) : audioError ? (
                  <p className='text-xs text-destructive text-center py-4'>
                    {audioError}
                  </p>
                ) : audioUrl ? (
                  <audio controls autoPlay src={audioUrl} className='w-full'>
                    Your browser does not support audio playback.
                  </audio>
                ) : null}
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </TooltipProvider>
  );
}
