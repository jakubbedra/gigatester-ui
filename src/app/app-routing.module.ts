import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TestViewComponent } from './tests/test-view/test-view.component';
import { QuestionCardComponent } from './questions/question-card/question-card.component';
import { TestSummaryComponent } from './tests/test-summary/test-summary.component';
import { SubjectsListComponent } from './admin/subjects-list/subjects-list.component';
import { CrosswordsListComponent } from './admin/crosswords-list/crosswords-list.component';
import { CrosswordEditComponent } from './admin/crossword-edit/crossword-edit.component';
import { TestsListComponent } from './admin/tests-list/tests-list.component';
import { TestEditComponent } from './admin/test-edit/test-edit.component';
import { AllAtOnceComponent } from './tests/all-at-once/all-at-once.component';
import { CrosswordViewComponent } from './crosswords/crossword-view/crossword-view.component';
import { CrosswordPlayComponent } from './crosswords/crossword-play/crossword-play.component';
import { CrosswordMultiplayerPlayComponent } from './crosswords/crossword-multiplayer-play/crossword-multiplayer-play.component';
import { CrosswordTestRunComponent } from './crosswords/crossword-test-run/crossword-test-run.component';
import { LoginComponent } from './auth/login/login.component';
import { ResetPasswordComponent } from './auth/reset-password/reset-password.component';
import { AccountComponent } from './account/account.component';
import { HomeComponent } from './home/home.component';
import { UsersListComponent } from './admin/users-list/users-list.component';
import { RolesListComponent } from './admin/roles-list/roles-list.component';
import { AiGeneratorComponent } from './admin/ai-generator/ai-generator.component';
import { InboxComponent } from './admin/inbox/inbox.component';
import { MetricsComponent } from './metrics/metrics.component';
import { CalendarComponent } from './calendar/calendar.component';
import { TodoListComponent } from './todos/todo-list/todo-list.component';
import { FeatureFlagsComponent } from './admin/feature-flags/feature-flags.component';
import { FeatureFlagGuard } from './guard/feature-flag.guard';
import { GraphCollectionsComponent } from './admin/graph-collections/graph-collections.component';
import { JoinGroupComponent } from './calendar/join-group/join-group.component';
import { UserProfileComponent } from './user-profile/user-profile.component';
import { GraphLabComponent } from './admin/graph-lab/graph-lab.component';
import { ExamAttemptComponent } from './tests/exam-attempt/exam-attempt.component';
import { ArticleViewComponent } from './articles/article-view/article-view.component';
import { ArticleEditComponent } from './articles/article-edit/article-edit.component';
import { ArticleListComponent } from './articles/article-list/article-list.component';
import { CodingPlayComponent } from './coding/coding-play/coding-play.component';
import { CodingEditComponent } from './coding/coding-edit/coding-edit.component';
import { CodingListComponent } from './coding/coding-list/coding-list.component';
import { GraphsListComponent } from './admin/graphs-list/graphs-list.component';
import { GraphGameListComponent } from './graph-game/graph-game-list/graph-game-list.component';
import { GraphGamePlayComponent } from './graph-game/graph-game-play/graph-game-play.component';
import { AdminGuard } from './guard/admin.guard';
import { AuthGuard } from './guard/auth.guard';
import { ModeratorGuard } from './guard/moderator.guard';

const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'home', component: HomeComponent, canActivate: [AuthGuard] },
  { path: 'account', component: AccountComponent, canActivate: [AuthGuard] },
  { path: 'metrics', component: MetricsComponent, canActivate: [AuthGuard] },
  { path: 'calendar', component: CalendarComponent, canActivate: [AuthGuard] },
  { path: 'todos', component: TodoListComponent, canActivate: [AuthGuard, FeatureFlagGuard], data: { feature: 'TODO_LIST' } },
  { path: 'admin/feature-flags', component: FeatureFlagsComponent, canActivate: [AuthGuard, AdminGuard] },
  { path: 'calendar/join/:token', component: JoinGroupComponent, canActivate: [AuthGuard] },
  { path: 'tests/:id', component: TestViewComponent, canActivate: [AuthGuard] },
  { path: 'tests/:testId/attempts/:stateId', component: ExamAttemptComponent, canActivate: [AuthGuard] },
  { path: 'tests/:id/executions', component: QuestionCardComponent, canActivate: [AuthGuard] },
  { path: 'tests/:id/executions/all', component: AllAtOnceComponent, canActivate: [AuthGuard] },
  { path: 'tests/:id/summary', component: TestSummaryComponent, canActivate: [AuthGuard] },
  { path: 'admin/subjects', component: SubjectsListComponent, canActivate: [AuthGuard, ModeratorGuard] },
  { path: 'admin/subject-groups', component: HomeComponent, canActivate: [AuthGuard, ModeratorGuard] },
  { path: 'admin/crosswords', component: CrosswordsListComponent, canActivate: [AuthGuard, ModeratorGuard] },
  { path: 'admin/crosswords/:id/edit', component: CrosswordEditComponent, canActivate: [AuthGuard, ModeratorGuard] },
  { path: 'admin/users', component: UsersListComponent, canActivate: [AuthGuard, AdminGuard] },
  { path: 'admin/roles', component: RolesListComponent, canActivate: [AuthGuard, AdminGuard] },
  { path: 'admin/graph-collections', component: GraphCollectionsComponent, canActivate: [AuthGuard, ModeratorGuard] },
  { path: 'admin/graph-lab', component: GraphLabComponent, canActivate: [AuthGuard, ModeratorGuard] },
  { path: 'articles/:id', component: ArticleViewComponent, canActivate: [AuthGuard] },
  { path: 'admin/articles', component: ArticleListComponent, canActivate: [AuthGuard, ModeratorGuard] },
  { path: 'admin/articles/:id/edit', component: ArticleEditComponent, canActivate: [AuthGuard, ModeratorGuard] },
  { path: 'coding/:id', component: CodingPlayComponent, canActivate: [AuthGuard] },
  { path: 'admin/coding-tasks', component: CodingListComponent, canActivate: [AuthGuard, ModeratorGuard] },
  { path: 'admin/coding-tasks/:id/edit', component: CodingEditComponent, canActivate: [AuthGuard, ModeratorGuard] },
  { path: 'admin/graphs', component: GraphsListComponent, canActivate: [AuthGuard, ModeratorGuard] },
  { path: 'graphs/play', component: GraphGameListComponent, canActivate: [AuthGuard] },
  { path: 'graphs/sessions/:id', component: GraphGamePlayComponent, canActivate: [AuthGuard] },
  { path: 'subjects/:id', component: TestsListComponent, canActivate: [AuthGuard] },
  { path: 'tests', component: TestsListComponent, canActivate: [AuthGuard] },
  { path: 'admin/tests', component: TestsListComponent, canActivate: [AuthGuard, ModeratorGuard] },
  { path: 'admin/tests/:id/edit', component: TestEditComponent, canActivate: [AuthGuard, ModeratorGuard] },
  { path: 'admin/ai-generator', component: AiGeneratorComponent, canActivate: [AuthGuard, ModeratorGuard] },
  { path: 'admin/inbox', component: InboxComponent, canActivate: [AuthGuard] },
  { path: 'crosswords/states/:id', component: CrosswordPlayComponent, canActivate: [AuthGuard] },
  { path: 'crosswords/sessions/:id', component: CrosswordMultiplayerPlayComponent, canActivate: [AuthGuard] },
  { path: 'crosswords/:id/test-run', component: CrosswordTestRunComponent, canActivate: [AuthGuard] },
  { path: 'crosswords/:id', component: CrosswordViewComponent, canActivate: [AuthGuard] },
  { path: 'users/:id', component: UserProfileComponent, canActivate: [AuthGuard] },
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: '**', redirectTo: 'home' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
