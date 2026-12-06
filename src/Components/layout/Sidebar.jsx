import {
  BarChart3,
  Box,
  Building2,
  ChevronRight,
  CircleHelp,
  FileUp,
  Home,
  Menu,
  ReceiptText,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useWorkspace } from '../../features/workspace/useWorkspace.js'
import {
  BUSINESSES_PATH,
  DASHBOARD_PATH,
  businessPath,
  getActiveSection,
} from '../../features/workspace/workspaceRoutes.js'
import { useLanguage } from '../../i18n/useLanguage.js'
import { Brand } from '../Brand'

const navigation = [
  { id: 'home', icon: Home },
  { id: 'dashboard', icon: BarChart3 },
  { id: 'businesses', icon: Building2 },
  { id: 'products', icon: Box },
  { id: 'sales', icon: ReceiptText },
  { id: 'imports', icon: FileUp },
  { id: 'scenarios', icon: Sparkles },
]

export function Sidebar({ isOpen, onNavigate, onToggle }) {
  const { t } = useLanguage()
  const { pathname } = useLocation()
  const { activeBusiness, defaultBusiness, isNotFound } = useWorkspace()
  const activeSection = isNotFound ? 'notFound' : getActiveSection(pathname)
  const currentBusinessId = activeBusiness?.id ?? defaultBusiness.id
  const dashboardTarget =
    activeSection === 'overview'
      ? businessPath(currentBusinessId)
      : DASHBOARD_PATH

  function getTarget(sectionId) {
    if (sectionId === 'home') {
      return '/'
    }

    if (sectionId === 'dashboard') {
      return dashboardTarget
    }

    if (sectionId === 'businesses') {
      return BUSINESSES_PATH
    }

    return businessPath(currentBusinessId, sectionId)
  }

  function isActive(sectionId) {
    if (sectionId === 'home') {
      return activeSection === 'landing'
    }

    if (sectionId === 'dashboard') {
      return activeSection === 'dashboard' || activeSection === 'overview'
    }

    return activeSection === sectionId
  }

  return (
    <aside className={`sidebar${isOpen ? ' sidebar--open' : ''}`}>
      <div className="sidebar__top">
        <Brand to="/" />
        <button
          className="sidebar__menu-toggle"
          type="button"
          onClick={onToggle}
          aria-label={isOpen ? t('nav.closeMenu') : t('nav.openMenu')}
          aria-expanded={isOpen}
        >
          {isOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
      </div>

      <div className="sidebar__label">{t('nav.workspace')}</div>
      <nav className="sidebar__navigation" aria-label={t('nav.mainNavigation')}>
        {navigation.map(({ id, icon: Icon }) => (
          <Link
            className={`nav-item${isActive(id) ? ' nav-item--active' : ''}`}
            key={id}
            to={getTarget(id)}
            onClick={onNavigate}
            aria-current={isActive(id) ? 'page' : undefined}
            data-nav={id}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{t(`nav.${id}`)}</span>
            {id !== 'dashboard' && (
              <ChevronRight
                className="nav-item__arrow directional-icon"
                size={15}
              />
            )}
          </Link>
        ))}
      </nav>

      <div className="sidebar__bottom">
        <div className="sidebar__support">
          <div className="sidebar__support-icon">
            <CircleHelp size={17} />
          </div>
          <div>
            <p>{t('nav.helpTitle')}</p>
            <span>{t('nav.helpSubtitle')}</span>
          </div>
        </div>
        <Link
          className={`nav-item sidebar__settings${
            activeSection === 'settings' ? ' nav-item--active' : ''
          }`}
          to={businessPath(currentBusinessId, 'settings')}
          onClick={onNavigate}
          aria-current={activeSection === 'settings' ? 'page' : undefined}
          data-nav="settings"
        >
          <Settings2 size={18} strokeWidth={1.8} />
          <span>{t('nav.settings')}</span>
        </Link>
        <div className="sidebar__version">{t('nav.version')}</div>
      </div>
    </aside>
  )
}
