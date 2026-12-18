import { useApp } from './useApp';
import { Shell } from './Shell';
import { OverviewPage } from '../features/overview/OverviewPage';
import { PapersPage } from '../features/papers/PapersPage';
import { PracticePage } from '../features/practice/PracticePage';
import { HistoryPage } from '../features/history/HistoryPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { OnboardingWizard } from '../features/onboarding/OnboardingWizard';
export function App() {
  const app = useApp();
  if (!app.onboardingComplete) return <OnboardingWizard app={app}/>;
  return <Shell app={app}>{app.page === 'overview' ? <OverviewPage app={app}/> : app.page === 'papers' ? <PapersPage app={app}/> : app.page === 'practice' ? <PracticePage app={app}/> : app.page === 'history' ? <HistoryPage app={app}/> : <SettingsPage app={app}/>}</Shell>;
}
