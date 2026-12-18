import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, Chip, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { DataGrid, GridColDef } from '@mui/x-data-grid'
import { api, fmtTime, Page } from '../api'
import { FormDialog, PageTitle, useNotify } from '../ui'

interface Row { id: number; userId: number; username?: string | null; score: number; balance?: number | null; type: string; typeName?: string; detail?: string | null; refId?: number | null; inTime: string }
interface UserInfo { id: number; username: string; score: number; checkinCards: number }
interface D { page: Page<Row>; gain: number; spend: number; types: Record<string, string>; user?: UserInfo | null }
interface Q { username: string; type: string; start: string; end: string }

// 积分明细：每次积分变动一条（谁、什么时候、因为什么、加减多少、变动后余额）。按用户名查时可以给该用户发补签卡
export default function ScoreLogs() {
  const { fail, run } = useNotify()
  const [params, setParams] = useSearchParams()
  const initial: Q = { username: params.get('username') ?? '', type: params.get('type') ?? '', start: params.get('start') ?? '', end: params.get('end') ?? '' }
  const [form, setForm] = useState<Q>(initial)
  const [q, setQ] = useState<Q>(initial)
  const [pageNo, setPageNo] = useState(1)
  const [d, setD] = useState<D | null>(null)
  const [loading, setLoading] = useState(true)
  const [tick, setTick] = useState(0)
  const [grant, setGrant] = useState<{ count: string } | null>(null)

  useEffect(() => {
    let alive = true
    setLoading(true)
    api.get<D>('/admin/score_log/list', { ...q, pageNo })
      .then((r) => alive && setD(r)).catch((e) => alive && fail(e)).finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [q, pageNo, tick]) // eslint-disable-line

  const search = (next: Q = form) => {
    setQ(next); setPageNo(1)
    const p: Record<string, string> = {}
    Object.entries(next).forEach(([k, v]) => { if (v) p[k] = v })
    setParams(p, { replace: true })
  }
  const showUser = (username: string) => { const next = { ...form, username }; setForm(next); search(next) }

  // api.get 会把对象的键转成驼峰（checkin_makeup → checkinMakeup），类型值本来是下划线写法，这里转回去
  const types = useMemo(() => Object.entries(d?.types ?? {}).map(([k, v]) => [k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase()), v] as const), [d])
  const size = d?.page.size ?? 50
  const paginationModel = useMemo(() => ({ page: pageNo - 1, pageSize: size }), [pageNo, size])

  const columns: GridColDef<Row>[] = [
    { field: 'inTime', headerName: '时间', width: 200, valueFormatter: (v) => fmtTime(v as string) },
    { field: 'username', headerName: '用户', width: 140, renderCell: ({ row }) => row.username
      ? <Button size="small" sx={{ minWidth: 0, p: 0, textTransform: 'none' }} onClick={() => showUser(row.username!)}>{row.username}</Button>
      : <Typography variant="body2" color="text.secondary" sx={{ lineHeight: '52px' }}>已删除用户 #{row.userId}</Typography> },
    { field: 'typeName', headerName: '类型', width: 140, renderCell: ({ row }) => <Chip size="small" variant="outlined" label={row.typeName ?? row.type} /> },
    { field: 'score', headerName: '积分', width: 90, renderCell: ({ row }) => (
      <Typography variant="body2" sx={{ lineHeight: '52px', fontWeight: 600, color: row.score > 0 ? 'success.main' : 'error.main' }}>
        {row.score > 0 ? `+${row.score}` : row.score}
      </Typography>) },
    { field: 'balance', headerName: '余额', width: 90 },
    { field: 'detail', headerName: '说明', flex: 1, minWidth: 220 },
  ]

  const submitGrant = () => grant && d?.user && run(async () => {
    const n = Number(grant.count)
    if (!Number.isInteger(n) || n === 0) throw new Error('张数要是非 0 的整数（负数表示收回）')
    await api.post('/admin/checkin_card/grant', { username: d.user!.username, count: n })
    setGrant(null); setTick((x) => x + 1)
  }, '已更新补签卡')

  return (
    <>
      <PageTitle>积分明细</PageTitle>
      <Stack direction="row" spacing={2} sx={{ mb: 2, flexWrap: 'wrap', rowGap: 2 }}>
        <TextField size="small" label="用户名" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })}
          onKeyDown={(e) => { if (e.key === 'Enter') search() }} sx={{ width: 160 }} />
        <TextField size="small" select label="类型" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} sx={{ minWidth: 150 }}>
          <MenuItem value="">全部</MenuItem>
          {types.map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
        </TextField>
        <TextField size="small" type="date" label="开始日期" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })}
          slotProps={{ inputLabel: { shrink: true } }} />
        <TextField size="small" type="date" label="结束日期" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })}
          slotProps={{ inputLabel: { shrink: true } }} />
        <Button variant="contained" onClick={() => search()}>搜索</Button>
        <Button onClick={() => { const empty = { username: '', type: '', start: '', end: '' }; setForm(empty); search(empty) }}>清空</Button>
      </Stack>

      {q.username && d && !d.user && !loading && <Alert severity="warning" sx={{ mb: 2 }}>没有找到用户“{q.username}”</Alert>}
      {d?.user && (
        <Alert severity="info" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={() => setGrant({ count: '1' })}>发放补签卡</Button>}>
          {d.user.username}：当前积分 {d.user.score}，补签卡 {d.user.checkinCards} 张
        </Alert>
      )}
      {d && (
        <Typography sx={{ mb: 1 }} color="text.secondary">
          共 {d.page.total} 条；合计增加 <Box component="span" sx={{ color: 'success.main' }}>+{d.gain}</Box>，
          减少 <Box component="span" sx={{ color: 'error.main' }}>{d.spend}</Box>
        </Typography>
      )}
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>积分明细从这次上线开始记录，之前的变动没有记录。</Typography>
      <Box>
        <DataGrid autoHeight rows={d?.page.records ?? []} columns={columns as GridColDef[]} loading={loading}
          paginationMode="server" rowCount={d?.page.total ?? 0} paginationModel={paginationModel} pageSizeOptions={[size]}
          onPaginationModelChange={(m) => setPageNo(m.page + 1)}
          disableRowSelectionOnClick disableColumnFilter disableColumnMenu disableColumnSorting sx={{ bgcolor: 'background.paper' }}
          localeText={{ noRowsLabel: '没有积分记录' }} />
      </Box>

      <FormDialog open={!!grant} title={`给 ${d?.user?.username ?? ''} 发放补签卡`} onClose={() => setGrant(null)} onSubmit={submitGrant}>
        <TextField type="number" label="张数（负数表示收回）" value={grant?.count ?? ''} fullWidth sx={{ mt: 1 }}
          onChange={(e) => setGrant({ count: e.target.value })} />
      </FormDialog>
    </>
  )
}
