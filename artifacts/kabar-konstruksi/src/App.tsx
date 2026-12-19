import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import HomePage from '@/pages/home';
import ListingPage from '@/pages/listing';
import SearchPage from '@/pages/search';
import ArticlePage from '@/pages/article';
import PkbPubPage from '@/pages/pkb-pub';
import PipelinePage from '@/pages/pipeline';
import StaticPage from '@/pages/static-page';
import AdminLoginPage from '@/pages/admin/login';
import AdminDashboardPage from '@/pages/admin/dashboard';
import AdminArticlesPage from '@/pages/admin/articles';
import ArticleEditorPage from '@/pages/admin/article-editor';
import AdminProductsPage from '@/pages/admin/products';
import AdminSourcesPage from '@/pages/admin/sources';
import AdminPagesPage from '@/pages/admin/pages';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } },
});

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={HomePage} />
        <Route path="/kategori/:slug">{() => <ListingPage kind="kategori" />}</Route>
        <Route path="/wilayah/:slug">{() => <ListingPage kind="wilayah" />}</Route>
        <Route path="/cari" component={SearchPage} />
        <Route path="/artikel/:slug" component={ArticlePage} />
        <Route path="/pkb-pub" component={PkbPubPage} />
        <Route path="/pipeline" component={PipelinePage} />
        <Route path="/halaman/:slug" component={StaticPage} />
        <Route path="/admin/login" component={AdminLoginPage} />
        <Route path="/admin" component={AdminDashboardPage} />
        <Route path="/admin/artikel" component={AdminArticlesPage} />
        <Route path="/admin/artikel/baru" component={ArticleEditorPage} />
        <Route path="/admin/artikel/:id" component={ArticleEditorPage} />
        <Route path="/admin/produk" component={AdminProductsPage} />
        <Route path="/admin/sumber" component={AdminSourcesPage} />
        <Route path="/admin/halaman" component={AdminPagesPage} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
