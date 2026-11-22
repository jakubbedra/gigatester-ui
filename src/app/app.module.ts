import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HTTP_INTERCEPTORS, HttpClient, HttpClientModule } from '@angular/common/http';
import { TranslateLoader, TranslateModule } from '@ngx-translate/core';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';
import { registerLocaleData } from '@angular/common';
import localePl from '@angular/common/locales/pl';

// Registered once at module load so `date` pipes can render Polish month/day
// names when passed the 'pl' locale explicitly (Angular's default LOCALE_ID
// stays 'en-US' — this only makes the 'pl' data available on request).
registerLocaleData(localePl, 'pl');

export function HttpLoaderFactory(http: HttpClient) {
  return new TranslateHttpLoader(http, './assets/i18n/', '.json');
}

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { SidebarComponent } from './sidebar/sidebar.component';
import { ClosedQuestionComponent } from './questions/closed-question/closed-question.component';
import { OpenQuestionComponent } from './questions/open-question/open-question.component';
import { QuestionCardComponent } from './questions/question-card/question-card.component';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { TestViewComponent } from './tests/test-view/test-view.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TestSummaryComponent } from './tests/test-summary/test-summary.component';
import { StatementQuestionComponent } from './questions/statement-question/statement-question.component';
import { SubjectsListComponent } from './admin/subjects-list/subjects-list.component';
import { SubjectGroupsListComponent } from './admin/subject-groups-list/subject-groups-list.component';
import { CrosswordsListComponent } from './admin/crosswords-list/crosswords-list.component';
import { CrosswordEditComponent } from './admin/crossword-edit/crossword-edit.component';
import { TestsListComponent } from './admin/tests-list/tests-list.component';
import { TestEditComponent } from './admin/test-edit/test-edit.component';
import { AllAtOnceComponent } from './tests/all-at-once/all-at-once.component';
import { CrosswordViewComponent } from './crosswords/crossword-view/crossword-view.component';
import { CrosswordPlayComponent } from './crosswords/crossword-play/crossword-play.component';
import { LoginComponent } from './auth/login/login.component';
import { ResetPasswordComponent } from './auth/reset-password/reset-password.component';
import { AccountComponent } from './account/account.component';
import { HomeComponent } from './home/home.component';
import { UsersListComponent } from './admin/users-list/users-list.component';
import { RolesListComponent } from './admin/roles-list/roles-list.component';
import { AiGeneratorComponent } from './admin/ai-generator/ai-generator.component';
import { InboxComponent } from './admin/inbox/inbox.component';
import { ToastComponent } from './toast/toast.component';
import { MetricsComponent } from './metrics/metrics.component';
import { AuthInterceptor } from './interceptor/auth.interceptor';
import { QuillModule } from 'ngx-quill';
import { LatexPipe } from './pipes/latex.pipe';
import { UserProfileComponent } from './user-profile/user-profile.component';
import { GraphLabComponent } from './admin/graph-lab/graph-lab.component';
import { CrosswordMultiplayerPlayComponent } from './crosswords/crossword-multiplayer-play/crossword-multiplayer-play.component';
import { CrosswordTestRunComponent } from './crosswords/crossword-test-run/crossword-test-run.component';
import { CalendarComponent } from './calendar/calendar.component';
import { JoinGroupComponent } from './calendar/join-group/join-group.component';
import { ExamAttemptComponent } from './tests/exam-attempt/exam-attempt.component';
import { ArticleViewComponent } from './articles/article-view/article-view.component';
import { ArticleRefsComponent } from './articles/article-refs/article-refs.component';
import { TodoListComponent } from './todos/todo-list/todo-list.component';
import { FeatureFlagsComponent } from './admin/feature-flags/feature-flags.component';
import { GraphCollectionsComponent } from './admin/graph-collections/graph-collections.component';
import { ArticleEditComponent } from './articles/article-edit/article-edit.component';
import { ArticleListComponent } from './articles/article-list/article-list.component';
import { ArticleHtmlPipe } from './pipes/article-html.pipe';
import { PythonEditorComponent } from './coding/python-editor/python-editor.component';
import { CodingPlayComponent } from './coding/coding-play/coding-play.component';
import { CodingEditComponent } from './coding/coding-edit/coding-edit.component';
import { CodingListComponent } from './coding/coding-list/coding-list.component';
import { GraphsListComponent } from './admin/graphs-list/graphs-list.component';
import { GraphGameListComponent } from './graph-game/graph-game-list/graph-game-list.component';
import { GraphGamePlayComponent } from './graph-game/graph-game-play/graph-game-play.component';

@NgModule({
  declarations: [
    AppComponent,
    SidebarComponent,
    ClosedQuestionComponent,
    OpenQuestionComponent,
    QuestionCardComponent,
    TestViewComponent,
    TestSummaryComponent,
    StatementQuestionComponent,
    SubjectsListComponent,
    SubjectGroupsListComponent,
    CrosswordsListComponent,
    CrosswordEditComponent,
    TestsListComponent,
    TestEditComponent,
    AllAtOnceComponent,
    CrosswordViewComponent,
    CrosswordPlayComponent,
    LoginComponent,
    AccountComponent,
    HomeComponent,
    UsersListComponent,
    RolesListComponent,
    ResetPasswordComponent,
    AiGeneratorComponent,
    InboxComponent,
    ToastComponent,
    MetricsComponent,
    LatexPipe,
    UserProfileComponent,
    GraphLabComponent,
    CrosswordMultiplayerPlayComponent,
    CrosswordTestRunComponent,
    CalendarComponent,
    JoinGroupComponent,
    GraphGameListComponent,
    GraphGamePlayComponent,
    GraphsListComponent,
    CodingPlayComponent,
    PythonEditorComponent,
    ArticleViewComponent,
    ArticleRefsComponent,
    TodoListComponent,
    FeatureFlagsComponent,
    GraphCollectionsComponent,
    ArticleEditComponent,
    ArticleListComponent,
    ArticleHtmlPipe,
    CodingEditComponent,
    CodingListComponent,
    ExamAttemptComponent,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    DragDropModule,
    HttpClientModule,
    ReactiveFormsModule,
    FormsModule,
    TranslateModule.forRoot({
      loader: { provide: TranslateLoader, useFactory: HttpLoaderFactory, deps: [HttpClient] },
      defaultLanguage: 'en'
    }),
    QuillModule.forRoot()
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
