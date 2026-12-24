import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/auth-context';
import ProtectedRoute, {
  ProtectedLogRoute,
} from './components/protected-route';
import PublicRoute from './components/public-routes';
import SidebarComponent from './components/sidebar-component';
import { GlobalProgressBar } from './components/global-progress-bar';
import ChristmasSnow from './components/christmas-snow';
import ChristmasSanta from './components/christmas-santa';
import ChristmasClickEffects from './components/christmas-click-effects';
import { Spinner } from './components/ui/spinner';
import DealsKanban from './components/deals/deals-kanban';
import HiringKanban from './components/hiring/hiring-kanban';
import CandidateKanban from './components/hiring/candidate-kanban';
import CreateJobRequirement from './components/hiring/create-job-requirement';
import CreateCandidate from './components/hiring/create-candidate';
import GstHistoryPage from './pages/gst-page';
import ItrAnalysisPage from './pages/itr-page';
import GstReportPage from './components/gst-reports/GstReportPage';
import ExistingReports from './pages/cibil/ExistingReports';
import ViewReport from './pages/cibil/ViewReport';
import LimitsReportPage from './pages/limitsreport';
import InvoicingMasterPage from './pages/invoicing-master';
import DistributorMasterPage from './pages/distributor-master';
import GstReportTab from './components/accounts/gst-report-tab';

// Lazy loaded pages and heavy route components
const AccountPage = lazy(() => import('./pages/accounts-page'));
const AccountTasksPage = lazy(() => import('./pages/account-tasks-page'));
const CallRecordingsPage = lazy(() => import('./pages/call-recordings-page'));
const DealTasksPage = lazy(()=>import('./pages/deal-tasks-page'))
const ContactPage = lazy(() => import('./pages/contact-page'));
const UpdateAccounts = lazy(
  () => import('./components/accounts/update-accounts'),
);
const UpdateContacts = lazy(
  () => import('./components/contacts/update-contacts'),
);
const NotFoundPage = lazy(() => import('./pages/not-found-page'));
const CreateContact = lazy(
  () => import('./components/contacts/create-contact'),
);
const AuditLogs = lazy(() => import('./components/log/audit-log'));
const ProjectLogs = lazy(() => import('./components/log/project-log'));
const DealsPage = lazy(() => import('./pages/deals-page'));
const TicketsPage = lazy(() => import('./pages/tickets-page'));
const UpdateDeals = lazy(() => import('./components/deals/update-deals'));
const Project = lazy(() => import('./components/projects/project'));
const Task = lazy(() => import('./components/projects/task'));
const CreateDeal = lazy(() => import('./components/deals/create-deals'));
const SignInPage = lazy(() => import('./pages/signin-page'));
const Export = lazy(() => import('./components/export/export'));
const TicketsKanban = lazy(() => import('./components/tickets/tickets-kanban'));
const CreateTicket = lazy(() => import('./components/tickets/create-ticket'));
const UpdateTicketsKanban = lazy(
  () => import('./components/tickets/update-kanban-tickets'),
);

const CreateAccount = lazy(
  () => import('./components/accounts/create-account'),
);
const GstAndCibil = lazy(() => import('./pages/gst-cibil/gst-cibil-page'))

const Revenue = lazy(() => import('./pages/revenue'));
const CreateRevenue = lazy(() => import('./components/revenue/create-revenue'));
const UpdateRevenue = lazy(() => import('./components/revenue/update-revenue'));
const BsaAnalysisPage = lazy(() => import('./pages/bsa-analysis-page'));
const GstAnalysisPage = lazy(() => import('./pages/gst-page'));
const SupportTicketsPage = lazy(() => import('./pages/support-tickets-page'));
const WhatsAppPage = lazy(() => import('./pages/whatsapp-page'));
// const AccStatusJourney = lazy(() => import('./pages/accounts-status-page'));


export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ChristmasSnow />
        <ChristmasSanta />
        <ChristmasClickEffects />
        <GlobalProgressBar />
        <Suspense
          fallback={
            <div className='flex justify-center items-center h-screen'>
              <Spinner className='h-10 w-10' />
            </div>
          }
        >
          <Routes>
            <Route element={<PublicRoute />}>
              <Route path='/' element={<Navigate to='/login' replace />} />
              <Route path='/login' element={<SignInPage />} />
            </Route>

            <Route
              element={
                <ProtectedRoute>
                  <SidebarComponent />
                </ProtectedRoute>
              }
            >
              <Route path='/accounts' element={<AccountPage />} />
              <Route path='/account-tasks' element={<AccountTasksPage />} />
              <Route element={<ProtectedLogRoute />}>
                <Route path='/telecrm-call-recordings' element={<CallRecordingsPage />} />
                <Route
                  path='/whatsapp-records'
                  element={<CallRecordingsPage defaultTab='whatsapp' />}
                />
              </Route>
              <Route
                path='/r1xvoice-recordings'
                element={<CallRecordingsPage defaultTab='r1voice' />}
              />
              <Route
                path='/broadcast-whatsapp'
                element={<CallRecordingsPage defaultTab='broadcast' />}
              />
              <Route element={<ProtectedLogRoute />}>
                <Route path='/whatsapp' element={<WhatsAppPage />} />
              </Route>
              {/* <Route path='/acc-status-journey' element={<AccStatusJourney />} /> */}
              <Route path='/accounts/:id' element={<UpdateAccounts />} />
              <Route path='/accounts/:id/bsa' element={<BsaAnalysisPage />} />
              <Route path='/accounts/:id/itr' element={<ItrAnalysisPage />} />
              <Route path='/accounts/:id/gst' element={<GstHistoryPage />} />
              <Route path='/accounts/:id/cibil' element={<ExistingReports />} />
              <Route
                path='/accounts/:id/cibil/:cibilRefId/reports'
                element={<ViewReport />}
              />

              <Route
                path='/accounts/:id/gst/:gstReferenceId/reports'
                element={<GstReportPage />}
              />
              <Route path='/accounts/create' element={<CreateAccount />} />
              <Route path='/gst-cibil-report' element={<GstAndCibil />} />
              <Route path='/gst-cibil-report/:ref_id' element={<GstReportTab />} />
              <Route path='/contacts' element={<ContactPage />} />
              <Route path='/contacts/:id' element={<UpdateContacts />} />
              <Route path='/contacts-create' element={<CreateContact />} />
              <Route path='/deals' element={<DealsPage />} />
              <Route path='/deals-create' element={<CreateDeal />} />
              {/* /deals/:id */}
              <Route path='/deals/:id' element={<UpdateDeals />} />
              <Route path='/deal-tasks' element={<DealTasksPage />} />
              <Route path='/kanban-deals' element={<DealsKanban />} />

              <Route path='/tickets' element={<TicketsPage />} />
              <Route path='/kanban-tickets' element={<TicketsKanban />} />
              <Route path='/tickets/:id' element={<UpdateTicketsKanban />} />
              <Route
                path='/deals/:dealId/tickets/create'
                element={<CreateTicket />}
              />
              <Route path='/revenue' element={<Revenue />} />
              <Route path='/revenue-create' element={<CreateRevenue />} />
              <Route path='/revenue/:id' element={<UpdateRevenue />} />
              <Route path='/hiring' element={<HiringKanban />} />
              <Route path='/hiring-create' element={<CreateJobRequirement />} />
              <Route
                path='/hiring/:id/edit'
                element={<CreateJobRequirement />}
              />
              <Route path='/candidate-create' element={<CreateCandidate />} />
              <Route path='/candidate/:id/edit' element={<CreateCandidate />} />
              <Route path='/jr/:jrId' element={<CandidateKanban />} />
              <Route element={<ProtectedLogRoute />}>
                <Route path='/audit-logs' element={<AuditLogs />} />
                <Route path='/project-logs' element={<ProjectLogs />} />
              </Route>

              <Route path='/projects' element={<Project />} />
              <Route path='/projects/:id' element={<Task />} />
              <Route path='/exports' element={<Export />} />
              <Route path='/support-tickets' element={<SupportTicketsPage />} />
              <Route
                path='/invoicing-master'
                element={<InvoicingMasterPage />}
              />
              <Route
                path='/distributer-master'
                element={<DistributorMasterPage />}
              />
              <Route path='/limit-reports' element={<LimitsReportPage />} />

              <Route path='*' element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
