import { useState } from 'react'
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AppBar, Box, Button, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Toolbar, Typography, useMediaQuery, useTheme } from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import DashboardIcon from '@mui/icons-material/Dashboard'
import ArticleIcon from '@mui/icons-material/Article'
import CommentIcon from '@mui/icons-material/Comment'
import FolderIcon from '@mui/icons-material/Folder'
import LabelIcon from '@mui/icons-material/Label'
import PeopleIcon from '@mui/icons-material/People'
import BlockIcon from '@mui/icons-material/Block'
import SettingsIcon from '@mui/icons-material/Settings'
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings'
import GroupsIcon from '@mui/icons-material/Groups'
import KeyIcon from '@mui/icons-material/Key'
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import StorefrontIcon from '@mui/icons-material/Storefront'
import TimelineIcon from '@mui/icons-material/Timeline'
import { useAuth } from './auth'

const W = 208
export const NAV = [
  ['/', '仪表盘', <DashboardIcon />],
  ['/topics', '话题管理', <ArticleIcon />],
  ['/comments', '评论管理', <CommentIcon />],
  ['/files', '文件管理', <FolderIcon />],
  ['/tags', '标签管理', <LabelIcon />],
  ['/users', '用户管理', <PeopleIcon />],
  ['/score-logs', '积分明细', <TimelineIcon />],
  ['/exchange-products', '兑换商品', <CardGiftcardIcon />],
  ['/exchange-orders', '兑换记录', <ReceiptLongIcon />],
  ['/market-items', '用户集市', <StorefrontIcon />],
  ['/sensitive-words', '敏感词管理', <BlockIcon />],
  ['/system', '系统设置', <SettingsIcon />],
  ['/admin-users', '后台用户', <AdminPanelSettingsIcon />],
  ['/roles', '角色管理', <GroupsIcon />],
  ['/permissions', '权限管理', <KeyIcon />],
] as const

export default function Layout() {
  const { admin, logout } = useAuth()
  const loc = useLocation()
  const nav = useNavigate()
  const theme = useTheme()
  // 窄屏（手机/小平板）侧边栏收成抽屉，否则常驻的 208px 侧栏会把内容挤出屏幕
  const mobile = useMediaQuery(theme.breakpoints.down('md'))
  const [open, setOpen] = useState(false)
  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar>
          {mobile && (
            <IconButton color="inherit" edge="start" onClick={() => setOpen(true)} sx={{ mr: 1 }} aria-label="菜单"><MenuIcon /></IconButton>
          )}
          <Typography variant="h6" noWrap sx={{ flex: 1 }}>ZZBBS 后台管理</Typography>
          {!mobile && <Typography variant="body2" sx={{ mr: 2 }}>{admin?.username}</Typography>}
          <Button color="inherit" onClick={() => { logout(); nav('/login') }}>退出</Button>
        </Toolbar>
      </AppBar>
      <Drawer variant={mobile ? 'temporary' : 'permanent'} open={mobile ? open : true} onClose={() => setOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{ width: mobile ? 0 : W, flexShrink: 0, '& .MuiDrawer-paper': { width: W, boxSizing: 'border-box' } }}>
        <Toolbar />
        <List>
          {NAV.map(([to, label, icon]) => (
            <ListItemButton key={to} component={RouterLink} to={to} onClick={() => setOpen(false)}
              selected={to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(to)}>
              <ListItemIcon>{icon}</ListItemIcon><ListItemText primary={label} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
      <Box component="main" sx={{ flex: 1, p: { xs: 1.5, md: 3 }, minWidth: 0 }}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  )
}
