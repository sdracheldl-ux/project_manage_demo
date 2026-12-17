import { showBusinessConfig } from './store/policies'
import Policy from './pages/system/Policy'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import Mouhua from './pages/Mouhua'
import MouhuaDetail from './pages/MouhuaDetail'
import Zhuwai from './pages/Zhuwai'
import ZhuwaiDetail from './pages/ZhuwaiDetail'
import ZhaoshangList from './pages/ZhaoshangList'
import ZhaoshangDetail from './pages/ZhaoshangDetail'
import ZhaoshangClueDetail from './pages/ZhaoshangClueDetail'
import DailyClueList from './pages/DailyClueList'
import DailyClueDetail from './pages/DailyClueDetail'
import WeeklyReport from './pages/WeeklyReport'
import WeeklyReportEdit from './pages/WeeklyReportEdit'
import Zaitan from './pages/Zaitan'
import ZaitanDetail from './pages/ZaitanDetail'
import Qianyue from './pages/Qianyue'
import QianyueDetail from './pages/QianyueDetail'
import Luodi from './pages/Luodi'
import LuodiDetail from './pages/LuodiDetail'
import Yanpan from './pages/Yanpan'
import YanpanDetail from './pages/YanpanDetail'
import Tuiku from './pages/Tuiku'
import TuikuDetail from './pages/TuikuDetail'
import Targets from './pages/performance/Targets'
import ProgressTracking from './pages/performance/ProgressTracking'
import ApprovalManagement from './pages/performance/ApprovalManagement'
import CategoryPerformancePage from './pages/performance/CategoryPerformancePage'
import DashboardProject from './pages/DashboardProject'
import DashboardClue from './pages/DashboardClue'
import DashboardPerf from './pages/DashboardPerf'
import Account from './pages/system/Account'
import Role from './pages/system/Role'
import Log from './pages/system/Log'
import Field from './pages/system/Field'
import Overdue from './pages/system/Overdue'
import Notice from './pages/system/Notice'
import Profile from './pages/system/Profile'
import ChangePassword from './pages/system/ChangePassword'
import SignedOut from './pages/system/SignedOut'
import DashboardH5 from './pages/DashboardH5'
import EnterpriseSearch from './pages/EnterpriseSearch'
import EnterpriseDetail from './pages/enterprise/EnterpriseDetail'
import EnterpriseResult from './pages/enterprise/EnterpriseResult'
import EnterpriseFavorites from './pages/enterprise/EnterpriseFavorites'
import IndustryRankings from './pages/enterprise/IndustryRankings'
import OrgInvestDetail from './pages/enterprise/OrgInvestDetail'
import ReportEditor from './pages/enterprise/ReportEditor'

// 连续打开不同线索时，按路由重新加载详情，避免沿用上一条的分派状态。
function ClueDetailRoute({ page: Page }) {
  const { pathname, search } = useLocation()
  return <Page key={pathname + search} />
}

function App() {
  return (
    <Routes>
      {/* H5 移动端页面（无侧边栏布局） */}
      <Route path="/h5/dashboard" element={<DashboardH5 />} />
      <Route path="/signed-out" element={<SignedOut />} />

      <Route path="/" element={<MainLayout />}>
        <Route index element={<Navigate to="/project/zaitan" replace />} />
        <Route path="project/mouhua" element={<Mouhua />} />
        <Route path="project/mouhua/detail/:id" element={<MouhuaDetail />} />
        <Route path="project/zhuwai" element={<Zhuwai />} />
        <Route path="project/zhuwai/detail/:id" element={<ClueDetailRoute page={ZhuwaiDetail} />} />
        <Route path="project/zhaoshang" element={<ZhaoshangList />} />
        <Route path="project/zhaoshang/detail/:activityId" element={<ZhaoshangDetail />} />
        <Route path="project/zhaoshang/clue/:clueId" element={<ClueDetailRoute page={ZhaoshangClueDetail} />} />
        <Route path="project/daily" element={<DailyClueList />} />
        <Route path="project/daily/clue/:clueId" element={<ClueDetailRoute page={DailyClueDetail} />} />
        <Route path="project/zaitan" element={<Zaitan />} />
        <Route path="project/zaitan/detail/:id" element={<ZaitanDetail />} />
        <Route path="project/qianyue" element={<Qianyue />} />
        <Route path="project/qianyue/detail/:id" element={<QianyueDetail />} />
        <Route path="project/luodi" element={<Luodi />} />
        <Route path="project/luodi/detail/:id" element={<LuodiDetail />} />
        <Route path="project/yanpan" element={<Yanpan />} />
        <Route path="project/yanpan/detail/:id" element={<YanpanDetail />} />
        <Route path="project/tuiku" element={<Tuiku />} />
        <Route path="project/tuiku/detail/:id" element={<TuikuDetail />} />
        <Route path="overseas/weekly" element={<WeeklyReport />} />
        <Route path="overseas/weekly/edit/:id?" element={<WeeklyReportEdit />} />
        <Route path="performance/park" element={<CategoryPerformancePage category="park" />} />
        <Route path="performance/soe" element={<CategoryPerformancePage category="soe" />} />
        <Route path="performance/dept" element={<CategoryPerformancePage category="dept" />} />
        <Route path="performance" element={<Navigate to="/performance/park" replace />} />
        <Route path="dashboard/project" element={<DashboardProject />} />
        <Route path="dashboard/clue" element={<DashboardClue />} />
        <Route path="dashboard/perf" element={<DashboardPerf />} />
        <Route path="intelligence/enterprise" element={<EnterpriseSearch />} />
        <Route path="intelligence/enterprise/result" element={<EnterpriseResult />} />
        <Route path="intelligence/enterprise/favorites" element={<EnterpriseFavorites />} />
        <Route path="intelligence/enterprise/rankings" element={<IndustryRankings />} />
        {/* 产业研报：直接进入编写页（主布局内，保留左侧导航），列表页已移除 */}
        <Route path="intelligence/reports" element={<Navigate to="/intelligence/reports/edit" replace />} />
        <Route path="intelligence/reports/edit/:id?" element={<ReportEditor />} />
        <Route path="intelligence/enterprise/detail/:name" element={<EnterpriseDetail />} />
        <Route path="intelligence/enterprise/org/:orgId" element={<OrgInvestDetail />} />
        <Route path="system/account" element={<Account />} />
        <Route path="system/role" element={<Role />} />
        <Route path="system/policy" element={showBusinessConfig ? <Policy /> : <Navigate to="/project/luodi" replace />} />
        <Route path="system/log" element={<Log />} />
        <Route path="system/field" element={<Field />} />
        <Route path="system/overdue" element={<Overdue />} />
        <Route path="system/notice" element={<Notice />} />
        <Route path="system/profile" element={<Profile />} />
        <Route path="system/password" element={<ChangePassword />} />
      </Route>
    </Routes>
  )
}

export default App
