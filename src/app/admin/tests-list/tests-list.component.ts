import { Component, OnInit, HostListener } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, Observable, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { TranslateService } from '@ngx-translate/core';
import { GraphService, GraphSummary } from '../../service/graph.service';
import { CodingService, CodingTaskSummary } from '../../service/coding.service';
import { ArticleService, ArticleSummary } from '../../service/article.service';
import { TestService } from '../../service/test.service';
import { CrosswordService } from '../../service/crossword.service';
import { SubjectsService } from '../../service/subject.service';
import { CommentService } from '../../service/comment.service';
import { AuthService } from '../../service/auth.service';
import { PermissionService } from '../../service/permission.service';
import { SidebarRefreshService } from '../../service/sidebar-refresh.service';
import { CommentResponse, TestSummaryResponse, CrosswordSummaryResponse, SubjectAuthor, Permission } from '../../models/models.d';
import { AuthorCandidate } from '../../service/subject.service';

type ItemKind = 'test' | 'crossword' | 'graph' | 'article' | 'coding';
interface LayoutItem { type: 'item'; kind: ItemKind; id: string; }
interface LayoutFolder { type: 'folder'; id: string; name: string; children: LayoutEntry[]; }
type LayoutEntry = LayoutItem | LayoutFolder;
interface LayoutSection { id: string; name: string; children: LayoutEntry[]; }
interface ItemInfo { name: string; icon: string; draft: boolean; }

@Component({
  selector: 'app-tests-list',
  templateUrl: './tests-list.component.html',
  styleUrls: ['./tests-list.component.css']
})
export class TestsListComponent implements OnInit {
  tests: TestSummaryResponse[] = [];
  crosswords: CrosswordSummaryResponse[] = [];
  graphs: GraphSummary[] = [];
  subjectGraphIds: string[] = [];
  codingTasks: CodingTaskSummary[] = [];
  subjectCodingIds: string[] = [];
  articles: ArticleSummary[] = [];
  subjectArticleIds: string[] = [];
  openMenuId: string | null = null;

  subjectName: string | null = null;
  subjectId: string | null = null;
  subjectDescription: string | null = null;
  subjectDifficulty: number = 0;
  subjectTestIds: string[] = [];
  subjectCrosswordIds: string[] = [];
  comments: CommentResponse[] = [];
  subjectAuthors: SubjectAuthor[] = [];
  expandedReplies = new Set<string>();

  showAuthorPopup = false;
  authorCandidates: AuthorCandidate[] = [];
  authorCandidatesLoading = false;
  authorSearch = '';

  editingDescription = false;
  editDescriptionValue = '';
  savingDescription = false;

  quillModules = {
    toolbar: [
      [{ header: [1, 2, 3, false] }],
      ['bold', 'italic', 'underline'],
      [{ size: ['small', false, 'large', 'huge'] }],
      [{ list: 'ordered' }, { list: 'bullet' }],
      ['link'],
      ['clean']
    ]
  };

  newCommentText = '';
  submittingComment = false;

  replyingTo: string | null = null;
  replyText = '';
  submittingReply = false;

  showAddModal = false;
  newName = '';
  newClosed = 0;
  newOpen = 0;
  newPassing = 50;
  creating = false;

  constructor(
    private testService: TestService,
    private crosswordService: CrosswordService,
    private graphService: GraphService,
    private codingService: CodingService,
    private articleService: ArticleService,
    private translate: TranslateService,
    private subjectsService: SubjectsService,
    private commentService: CommentService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private permissionService: PermissionService,
    private sidebarRefreshService: SidebarRefreshService
  ) {}

  /** Governs the subject itself: description, difficulty, authors. */
  get canModify(): boolean {
    return this.permissionService.hasPermission(Permission.SUBJECTS_WRITE);
  }

  get canModifyTests(): boolean {
    return this.permissionService.hasPermission(Permission.TESTS_WRITE);
  }

  get canModifyCrosswords(): boolean {
    return this.permissionService.hasPermission(Permission.CROSSWORDS_WRITE);
  }

  /** Staff (moderators/admins) always see every section; everyone else only sees sections that have content. */
  get isStaff(): boolean {
    return this.permissionService.isStaff();
  }

  // ── Create from the subject page: make the item, attach it to this subject, open its editor ──
  createKind: 'crossword' | 'graph' | 'coding' | 'article' | null = null;
  createName = '';
  createBusy = false;

  openCreate(kind: 'crossword' | 'graph' | 'coding' | 'article') {
    this.createKind = kind;
    this.createName = '';
  }

  cancelCreate() {
    this.createKind = null;
  }

  private attachToSubject(patch: { tests?: string[]; crosswords?: string[]; graphs?: string[]; codingTasks?: string[]; articles?: string[] }): Observable<any> {
    if (!this.subjectId || !this.subjectName) return of(null);
    return this.subjectsService.updateSubject(this.subjectId, {
      name: this.subjectName,
      description: this.subjectDescription ?? '',
      difficulty: this.subjectDifficulty,
      tests: patch.tests ?? this.subjectTestIds,
      crosswords: patch.crosswords ?? this.subjectCrosswordIds,
      graphs: patch.graphs ?? this.subjectGraphIds,
      codingTasks: patch.codingTasks ?? this.subjectCodingIds,
      articles: patch.articles ?? this.subjectArticleIds
    });
  }

  private idOf(created: any): string {
    return typeof created === 'string' ? created : created?.id;
  }

  saveCreate() {
    if (!this.createKind || !this.createName.trim() || this.createBusy) return;
    const name = this.createName.trim();
    this.createBusy = true;
    const done = () => { this.createBusy = false; this.createKind = null; this.sidebarRefreshService.notify(); };
    if (this.createKind === 'crossword') {
      this.crosswordService.addCrossword({ name, terms: [] }).pipe(
        switchMap(created => this.attachToSubject({ crosswords: [...this.subjectCrosswordIds, this.idOf(created)] })
          .pipe(map(() => this.idOf(created))))
      ).subscribe({
        next: id => { done(); this.router.navigate(['/admin/crosswords', id, 'edit']); },
        error: () => { this.createBusy = false; }
      });
    } else if (this.createKind === 'article') {
      this.articleService.create({ name, content: '', published: false, relatedTestId: null }).pipe(
        switchMap(created => this.attachToSubject({ articles: [...this.subjectArticleIds, this.idOf(created)] })
          .pipe(map(() => this.idOf(created))))
      ).subscribe({
        next: id => { done(); this.router.navigate(['/admin/articles', id, 'edit']); },
        error: () => { this.createBusy = false; }
      });
    } else if (this.createKind === 'coding') {
      this.codingService.create(CodingService.blankRequest(name)).pipe(
        switchMap(created => this.attachToSubject({ codingTasks: [...this.subjectCodingIds, this.idOf(created)] })
          .pipe(map(() => this.idOf(created))))
      ).subscribe({
        next: id => { done(); this.router.navigate(['/admin/coding-tasks', id, 'edit']); },
        error: () => { this.createBusy = false; }
      });
    } else {
      this.graphService.addGraph({ name, graphJson: JSON.stringify({ vertices: [], edges: [], hyperedges: [] }) }).pipe(
        switchMap(created => this.attachToSubject({ graphs: [...this.subjectGraphIds, this.idOf(created)] })
          .pipe(map(() => this.idOf(created))))
      ).subscribe({
        next: id => { done(); this.router.navigate(['/admin/graph-lab'], { queryParams: { graphId: id } }); },
        error: () => { this.createBusy = false; }
      });
    }
  }

  get canModifyArticles(): boolean {
    return this.permissionService.hasPermission(Permission.ARTICLES_WRITE);
  }

  get canModifyCoding(): boolean {
    return this.permissionService.hasPermission(Permission.CODING_WRITE);
  }

  get canModifyGraphs(): boolean {
    return this.permissionService.hasPermission(Permission.GRAPHS_WRITE);
  }

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      this.subjectId = params.get('id') ?? this.route.snapshot.queryParamMap.get('subjectId');
      this.load();
    });
  }

  load() {
    if (this.subjectId) {
      this.subjectsService.getSubject(this.subjectId).pipe(
        switchMap(subject => {
          this.subjectName = subject.name;
          this.subjectDescription = subject.description;
          this.subjectDifficulty = subject.difficulty ?? 0;
          this.subjectTestIds = subject.tests ?? [];
          this.subjectCrosswordIds = subject.crosswords ?? [];
          this.subjectGraphIds = subject.graphs ?? [];
          this.subjectCodingIds = subject.codingTasks ?? [];
          this.subjectArticleIds = subject.articles ?? [];
          this.parseLayout(subject.layout);
          this.comments = subject.comments ?? [];
          this.subjectAuthors = subject.authors ?? [];
          const tests$ = subject.tests.length
            ? forkJoin(subject.tests.map(id => this.testService.getTest(id)))
            : of([]);
          const crosswords$ = (subject.crosswords ?? []).length
            ? forkJoin((subject.crosswords ?? []).map(id => this.crosswordService.getCrossword(id)))
            : of([]);
          const graphs$ = this.subjectGraphIds.length
            ? this.graphService.getPlayableGraphs().pipe(catchError(() => of([] as GraphSummary[])))
            : of([] as GraphSummary[]);
          const coding$ = this.subjectCodingIds.length
            ? this.codingService.listPlayable().pipe(catchError(() => of([] as CodingTaskSummary[])))
            : of([] as CodingTaskSummary[]);
          const articles$ = this.subjectArticleIds.length
            ? this.articleService.listReadable().pipe(catchError(() => of([] as ArticleSummary[])))
            : of([] as ArticleSummary[]);
          return forkJoin([tests$, crosswords$, graphs$, coding$, articles$]);
        })
      ).subscribe(([tests, crosswords, playableGraphs, playableCoding, readableArticles]: any) => {
        this.articles = (readableArticles as ArticleSummary[])
          .filter(x => this.subjectArticleIds.includes(x.id))
          .sort((p, q) => p.name.localeCompare(q.name));
        this.codingTasks = (playableCoding as CodingTaskSummary[])
          .filter(c => this.subjectCodingIds.includes(c.id))
          .sort((a, b) => a.name.localeCompare(b.name));
        this.graphs = (playableGraphs as GraphSummary[])
          .filter(g => this.subjectGraphIds.includes(g.id))
          .sort((a, b) => a.name.localeCompare(b.name));
        this.tests = tests
          .map((t: any) => ({ id: t.id, name: t.name }))
          .sort((a: TestSummaryResponse, b: TestSummaryResponse) => a.name.localeCompare(b.name));
        this.crosswords = crosswords
          .map((c: any) => ({ id: c.id, name: c.name, termCount: c.terms?.length ?? 0 }))
          .sort((a: CrosswordSummaryResponse, b: CrosswordSummaryResponse) => a.name.localeCompare(b.name));
      });
    } else {
      this.subjectName = null;
      this.subjectDescription = null;
      this.subjectDifficulty = 0;
      this.subjectTestIds = [];
      this.subjectCrosswordIds = [];
      this.subjectGraphIds = [];
      this.subjectCodingIds = [];
      this.subjectArticleIds = [];
      this.articles = [];
      this.codingTasks = [];
      this.graphs = [];
      this.comments = [];
      this.subjectAuthors = [];
      this.testService.getTests().subscribe(res => {
        this.tests = [...res.tests].sort((a, b) => a.name.localeCompare(b.name));
        this.crosswords = [];
      });
    }
  }

  hoverDifficulty: number | null = null;
  editingDifficulty = false;
  readonly tenArray = Array.from({ length: 10 }, (_, i) => i + 1);

  get effectiveDifficulty(): number {
    return this.editingDifficulty && this.hoverDifficulty !== null
      ? this.hoverDifficulty
      : this.subjectDifficulty;
  }

  setDifficulty(value: number) {
    if (!this.subjectId || !this.subjectName) return;
    this.subjectDifficulty = value;
    this.hoverDifficulty = null;
    this.editingDifficulty = false;
    this.subjectsService.updateSubject(this.subjectId, {
      name: this.subjectName,
      description: this.subjectDescription ?? '',
      difficulty: value,
      tests: this.subjectTestIds,
      crosswords: this.subjectCrosswordIds,
      graphs: this.subjectGraphIds
    }).subscribe({ error: () => { this.subjectDifficulty = this.subjectDifficulty; } });
  }

  difficultyLabelKey(value: number): string {
    if (value <= 2) return 'SUBJECTS.DIFFICULTY_EASY';
    if (value <= 4) return 'SUBJECTS.DIFFICULTY_MEDIUM';
    if (value <= 6) return 'SUBJECTS.DIFFICULTY_HARD';
    if (value <= 8) return 'SUBJECTS.DIFFICULTY_VERY_HARD';
    return 'SUBJECTS.DIFFICULTY_EXPERT';
  }

  readonly commentMaxLength = 250;

  submitComment() {
    if (!this.subjectId || !this.newCommentText.trim()) return;
    this.submittingComment = true;
    this.commentService.addComment(this.subjectId, this.newCommentText.trim()).subscribe({
      next: (c) => {
        this.comments = [c, ...this.comments];
        this.newCommentText = '';
        this.submittingComment = false;
      },
      error: () => { this.submittingComment = false; }
    });
  }

  startReply(commentId: string) {
    this.replyingTo = commentId;
    this.replyText = '';
  }

  cancelReply() {
    this.replyingTo = null;
    this.replyText = '';
  }

  submitReply(comment: CommentResponse) {
    if (!this.subjectId || !this.replyText.trim()) return;
    this.submittingReply = true;
    this.commentService.addReply(this.subjectId, comment.id, this.replyText.trim()).subscribe({
      next: (r) => {
        comment.responses = [...(comment.responses ?? []), r];
        this.replyingTo = null;
        this.replyText = '';
        this.submittingReply = false;
      },
      error: () => { this.submittingReply = false; }
    });
  }

  like(comment: CommentResponse) {
    if (!this.subjectId) return;
    this.commentService.like(this.subjectId, comment.id).subscribe(() => {
      if (comment.likedByMe) {
        comment.likes--;
        comment.likedByMe = false;
      } else {
        comment.likes++;
        comment.likedByMe = true;
        if (comment.dislikedByMe) { comment.dislikes--; comment.dislikedByMe = false; }
      }
    });
  }

  dislike(comment: CommentResponse) {
    if (!this.subjectId) return;
    this.commentService.dislike(this.subjectId, comment.id).subscribe(() => {
      if (comment.dislikedByMe) {
        comment.dislikes--;
        comment.dislikedByMe = false;
      } else {
        comment.dislikes++;
        comment.dislikedByMe = true;
        if (comment.likedByMe) { comment.likes--; comment.likedByMe = false; }
      }
    });
  }

  timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  }

  avatarFallback(username: string): string {
    return username?.charAt(0).toUpperCase() ?? '?';
  }

  toggleMenu(event: Event, id: string) {
    event.stopPropagation();
    this.openMenuId = this.openMenuId === id ? null : id;
  }

  @HostListener('document:click')
  closeMenu() {
    this.openMenuId = null;
  }

  edit(event: Event, id: string) {
    event.stopPropagation();
    this.openMenuId = null;
    this.router.navigate(['/admin/tests', id, 'edit']);
  }

  delete(event: Event, id: string) {
    event.stopPropagation();
    this.openMenuId = null;
    if (confirm('Are you sure you want to delete this test?')) {
      this.testService.deleteTest(id).subscribe(() => this.load());
    }
  }

  openAdd() {
    this.newName = '';
    this.newClosed = 0;
    this.newOpen = 0;
    this.newPassing = 50;
    this.showAddModal = true;
  }

  saveAdd() {
    if (!this.newName.trim()) return;
    this.creating = true;
    this.testService.addTest({
      name: this.newName.trim(),
      questions: [],
      closedQuestionsCount: this.newClosed,
      openQuestionsCount: this.newOpen,
      passingPercentage: this.newPassing,
    }).subscribe({
      next: (created) => {
        const id = this.idOf(created);
        const finish = () => {
          this.creating = false;
          this.showAddModal = false;
          this.sidebarRefreshService.notify();
          this.router.navigate(['/admin/tests', id, 'edit']);
        };
        if (this.subjectId) {
          this.attachToSubject({ tests: [...this.subjectTestIds, id] }).subscribe({ next: finish, error: () => { this.creating = false; } });
        } else {
          finish();
        }
      },
      error: () => { this.creating = false; }
    });
  }

  cancelAdd() {
    this.showAddModal = false;
  }

  stopPropagation(event: Event) {
    event.stopPropagation();
  }

  openTest(id: string) {
    this.router.navigate(['/tests', id]);
  }

  openCrossword(id: string) {
    this.router.navigate(['/crosswords', id]);
  }

  editCrossword(event: Event, id: string) {
    event.stopPropagation();
    this.openMenuId = null;
    this.router.navigate(['/admin/crosswords', id, 'edit']);
  }

  deleteCrossword(event: Event, id: string) {
    event.stopPropagation();
    this.openMenuId = null;
    if (confirm('Are you sure you want to delete this crossword?')) {
      this.crosswordService.deleteCrossword(id).subscribe(() => this.load());
    }
  }

  openArticle(id: string) {
    this.router.navigate(['/articles', id]);
  }

  editArticle(event: Event, id: string) {
    event.stopPropagation();
    this.openMenuId = null;
    this.router.navigate(['/admin/articles', id, 'edit']);
  }

  deleteArticle(event: Event, id: string) {
    event.stopPropagation();
    this.openMenuId = null;
    if (confirm(this.translate.instant('ARTICLES.CONFIRM_DELETE'))) {
      this.articleService.delete(id).subscribe(() => this.load());
    }
  }

  openCoding(id: string) {
    this.router.navigate(['/coding', id]);
  }

  editCoding(event: Event, id: string) {
    event.stopPropagation();
    this.openMenuId = null;
    this.router.navigate(['/admin/coding-tasks', id, 'edit']);
  }

  deleteCoding(event: Event, id: string) {
    event.stopPropagation();
    this.openMenuId = null;
    if (confirm(this.translate.instant('CODING.CONFIRM_DELETE'))) {
      this.codingService.delete(id).subscribe(() => this.load());
    }
  }

  openGraph(id: string) {
    this.router.navigate(['/graphs/play'], { queryParams: { graphId: id } });
  }

  editGraph(event: Event, id: string) {
    event.stopPropagation();
    this.openMenuId = null;
    this.router.navigate(['/admin/graph-lab'], { queryParams: { graphId: id } });
  }

  deleteGraph(event: Event, id: string) {
    event.stopPropagation();
    this.openMenuId = null;
    if (confirm(this.translate.instant('TESTS_LIST.CONFIRM_DELETE_GRAPH'))) {
      this.graphService.deleteGraph(id).subscribe(() => this.load());
    }
  }

  canDeleteComment(comment: CommentResponse): boolean {
    if (this.canModify) return true;
    const user = this.authService.getUser();
    return !!user && user.username === comment.authorUsername;
  }

  deleteComment(comment: CommentResponse) {
    if (!this.subjectId) return;
    this.commentService.deleteComment(this.subjectId, comment.id).subscribe(() => {
      this.comments = this.comments.filter(c => c.id !== comment.id);
    });
  }

  startEditDescription() {
    this.editDescriptionValue = this.subjectDescription ?? '';
    this.editingDescription = true;
  }

  onEditorCreated(quill: any) {
    if (this.editDescriptionValue) {
      quill.clipboard.dangerouslyPasteHTML(0, this.editDescriptionValue);
    }
  }

  cancelEditDescription() {
    this.editingDescription = false;
  }

  saveDescription() {
    if (!this.subjectId || !this.subjectName) return;
    this.savingDescription = true;
    this.subjectsService.updateSubject(this.subjectId, {
      name: this.subjectName,
      description: this.editDescriptionValue,
      difficulty: this.subjectDifficulty,
      tests: this.subjectTestIds,
      crosswords: this.subjectCrosswordIds,
      graphs: this.subjectGraphIds
    }).subscribe({
      next: () => {
        this.subjectDescription = this.editDescriptionValue;
        this.editingDescription = false;
        this.savingDescription = false;
      },
      error: () => { this.savingDescription = false; }
    });
  }

  toggleReplies(commentId: string): void {
    if (this.expandedReplies.has(commentId)) {
      this.expandedReplies.delete(commentId);
    } else {
      this.expandedReplies.add(commentId);
    }
  }

  repliesExpanded(commentId: string): boolean {
    return this.expandedReplies.has(commentId);
  }

  openUserProfile(userId: string): void {
    this.router.navigate(['/users', userId]);
  }

  openAuthorPopup(): void {
    if (!this.subjectId) return;
    this.showAuthorPopup = true;
    this.authorSearch = '';
    this.authorCandidatesLoading = true;
    this.subjectsService.getAuthorCandidates(this.subjectId).subscribe({
      next: (list) => { this.authorCandidates = list; this.authorCandidatesLoading = false; },
      error: () => { this.authorCandidatesLoading = false; }
    });
  }

  closeAuthorPopup(): void {
    this.showAuthorPopup = false;
  }

  get filteredCandidates(): AuthorCandidate[] {
    const q = this.authorSearch.trim().toLowerCase();
    if (!q) return this.authorCandidates;
    return this.authorCandidates.filter(c => c.username.toLowerCase().includes(q));
  }

  selectAuthor(candidate: AuthorCandidate): void {
    if (!this.subjectId) return;
    this.subjectsService.addAuthor(this.subjectId, candidate.id).subscribe({
      next: (subject) => {
        this.subjectAuthors = subject.authors ?? [];
        // Remove from candidates list
        this.authorCandidates = this.authorCandidates.filter(c => c.id !== candidate.id);
      }
    });
  }

  removeAuthor(userId: string): void {
    if (!this.subjectId) return;
    this.subjectsService.removeAuthor(this.subjectId, userId).subscribe({
      next: (subject) => { this.subjectAuthors = subject.authors ?? []; }
    });
  }

  goBack() {
    this.router.navigate(['/home']);
  }

  // ── Custom layout: sections and folders of mixed items ──

  /** Null = the default per-type sections. */
  layoutSections: LayoutSection[] | null = null;
  layoutEditing = false;
  savingLayout = false;
  openFolders = new Set<string>();
  private dragEntry: LayoutEntry | null = null;
  private placed = new Set<string>();
  private layoutBackup: string | null = null;

  private parseLayout(json: string | null | undefined) {
    this.layoutSections = null;
    if (json) {
      try {
        const parsed = JSON.parse(json);
        if (Array.isArray(parsed?.sections)) this.layoutSections = parsed.sections;
      } catch { /* broken layout: fall back to default */ }
    }
    this.refreshPlaced();
  }

  private newId(): string {
    return Math.random().toString(36).slice(2, 10);
  }

  private key(kind: ItemKind, id: string) { return kind + ':' + id; }

  private refreshPlaced() {
    this.placed.clear();
    const walk = (list: LayoutEntry[]): void => list.forEach(e =>
      e.type === 'item' ? this.placed.add(this.key(e.kind, e.id)) : walk(e.children));
    (this.layoutSections ?? []).forEach(s => walk(s.children));
  }

  /** Items of a type not placed in any custom section; these keep showing in the default sections. */
  free<T extends { id: string }>(items: T[], kind: ItemKind): T[] {
    return this.placed.size ? items.filter(i => !this.placed.has(this.key(kind, i.id))) : items;
  }

  get hasCustomLayout(): boolean {
    return !!this.layoutSections && this.layoutSections.length > 0;
  }

  itemInfo(e: LayoutItem): ItemInfo | null {
    switch (e.kind) {
      case 'test': { const x = this.tests.find(t => t.id === e.id); return x ? { name: x.name, icon: '📝', draft: false } : null; }
      case 'crossword': { const x = this.crosswords.find(t => t.id === e.id); return x ? { name: x.name, icon: '🔠', draft: false } : null; }
      case 'graph': { const x = this.graphs.find(t => t.id === e.id); return x ? { name: x.name, icon: '🕸️', draft: false } : null; }
      case 'article': { const x = this.articles.find(t => t.id === e.id); return x ? { name: x.name, icon: '📄', draft: !x.published } : null; }
      case 'coding': { const x = this.codingTasks.find(t => t.id === e.id); return x ? { name: x.name, icon: '💻', draft: false } : null; }
    }
    return null;
  }

  openItem(e: LayoutItem) {
    if (this.layoutEditing) return;
    switch (e.kind) {
      case 'test': return this.openTest(e.id);
      case 'crossword': return this.openCrossword(e.id);
      case 'graph': return this.openGraph(e.id);
      case 'article': return this.openArticle(e.id);
      case 'coding': return this.openCoding(e.id);
    }
  }

  canEditItem(kind: ItemKind): boolean {
    switch (kind) {
      case 'test': return this.canModifyTests;
      case 'crossword': return this.canModifyCrosswords;
      case 'graph': return this.canModifyGraphs;
      case 'article': return this.canModifyArticles;
      case 'coding': return this.canModifyCoding;
    }
    return false;
  }

  editItem(event: Event, e: LayoutItem) {
    switch (e.kind) {
      case 'test': return this.edit(event, e.id);
      case 'crossword': return this.editCrossword(event, e.id);
      case 'graph': return this.editGraph(event, e.id);
      case 'article': return this.editArticle(event, e.id);
      case 'coding': return this.editCoding(event, e.id);
    }
  }

  /** Unplaced items, for the "add to section" picker. */
  get unplacedOptions(): { value: string; label: string }[] {
    const out: { value: string; label: string }[] = [];
    const add = (kind: ItemKind, icon: string, items: { id: string; name: string }[]) =>
      this.free(items, kind).forEach(i => out.push({ value: this.key(kind, i.id), label: icon + ' ' + i.name }));
    add('test', '📝', this.tests);
    add('crossword', '🔠', this.crosswords);
    add('graph', '🕸️', this.graphs);
    add('article', '📄', this.articles);
    add('coding', '💻', this.codingTasks);
    return out;
  }

  folderCount(f: LayoutFolder): number {
    return f.children.reduce((n, e) => n + (e.type === 'item' ? (this.itemInfo(e) ? 1 : 0) : this.folderCount(e)), 0);
  }

  /** Sections/folders with nothing visible are hidden from students. */
  hasVisible(list: LayoutEntry[]): boolean {
    return list.some(e => e.type === 'item' ? !!this.itemInfo(e) : this.hasVisible(e.children));
  }

  toggleFolder(f: LayoutFolder) {
    if (this.openFolders.has(f.id)) this.openFolders.delete(f.id); else this.openFolders.add(f.id);
  }

  startLayoutEdit() {
    this.layoutBackup = JSON.stringify(this.layoutSections);
    if (!this.layoutSections) this.layoutSections = [];
    this.layoutEditing = true;
    this.refreshPlaced();
  }

  cancelLayoutEdit() {
    this.layoutEditing = false;
    this.layoutSections = this.layoutBackup ? JSON.parse(this.layoutBackup) : null;
    this.refreshPlaced();
  }

  addSection() {
    this.layoutSections = [...(this.layoutSections ?? []),
      { id: this.newId(), name: this.translate.instant('TESTS_LIST.LAYOUT_NEW_SECTION'), children: [] }];
  }

  moveSection(index: number, dir: -1 | 1) {
    const list = this.layoutSections!;
    const t = index + dir;
    if (t < 0 || t >= list.length) return;
    [list[index], list[t]] = [list[t], list[index]];
  }

  deleteSection(index: number) {
    if (!confirm(this.translate.instant('TESTS_LIST.LAYOUT_CONFIRM_DELETE_SECTION'))) return;
    this.layoutSections!.splice(index, 1);
    this.refreshPlaced();
  }

  addFolder(list: LayoutEntry[]) {
    const f: LayoutFolder = { type: 'folder', id: this.newId(), name: this.translate.instant('TESTS_LIST.LAYOUT_NEW_FOLDER'), children: [] };
    list.push(f);
    this.openFolders.add(f.id);
  }

  addFromSelect(list: LayoutEntry[], event: Event) {
    const select = event.target as HTMLSelectElement;
    const [kind, id] = select.value.split(':');
    select.value = '';
    if (!kind || !id) return;
    list.push({ type: 'item', kind: kind as ItemKind, id });
    this.refreshPlaced();
  }

  /** Removes an entry; its items go back to the default sections. */
  removeEntry(list: LayoutEntry[], index: number) {
    const e = list[index];
    if (e.type === 'folder' && e.children.length && !confirm(this.translate.instant('TESTS_LIST.LAYOUT_CONFIRM_DELETE_FOLDER'))) return;
    list.splice(index, 1);
    this.refreshPlaced();
  }

  /** Drag source: a layout entry, or a card from the default sections. */
  onDragStart(event: DragEvent, e: LayoutEntry) {
    if (!this.layoutEditing) { event.preventDefault(); return; }
    event.stopPropagation();
    this.dragEntry = e;
    event.dataTransfer?.setData('text/plain', e.type === 'item' ? e.id : e.name);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  dragItem(event: DragEvent, kind: ItemKind, id: string) {
    this.onDragStart(event, { type: 'item', kind, id });
  }

  onDragOver(event: DragEvent) {
    if (this.layoutEditing && this.dragEntry) event.preventDefault();
  }

  /** Drop before position index of list (index = length appends). */
  onDrop(event: DragEvent, list: LayoutEntry[], index: number) {
    event.preventDefault();
    event.stopPropagation();
    const e = this.dragEntry;
    this.dragEntry = null;
    if (!e || !this.layoutSections) return;
    if (e.type === 'folder' && (e.children === list || this.folderContains(e, list))) return;
    const found = this.locate(e);
    let entry: LayoutEntry = e;
    if (found) {
      found.list.splice(found.index, 1);
      if (found.list === list && found.index < index) index--;
      entry = found.entry;
    }
    list.splice(Math.max(0, Math.min(index, list.length)), 0, entry);
    this.refreshPlaced();
  }

  onDropIntoFolder(event: DragEvent, f: LayoutFolder) {
    if (this.dragEntry === f) { event.preventDefault(); event.stopPropagation(); this.dragEntry = null; return; }
    this.onDrop(event, f.children, f.children.length);
  }

  /** Dropping a placed item onto the default sections takes it out of the layout. */
  onDropToDefault(event: DragEvent) {
    event.preventDefault();
    const e = this.dragEntry;
    this.dragEntry = null;
    if (!e || e.type !== 'item') return;
    const found = this.locate(e);
    if (found) { found.list.splice(found.index, 1); this.refreshPlaced(); }
  }

  private folderContains(f: LayoutFolder, list: LayoutEntry[]): boolean {
    return f.children.some(c => c.type === 'folder' && (c.children === list || this.folderContains(c, list)));
  }

  private locate(target: LayoutEntry): { list: LayoutEntry[]; index: number; entry: LayoutEntry } | null {
    const same = (e: LayoutEntry) => target.type === 'item'
      ? e.type === 'item' && e.kind === target.kind && e.id === target.id
      : e === target;
    const walk = (list: LayoutEntry[]): { list: LayoutEntry[]; index: number; entry: LayoutEntry } | null => {
      for (let i = 0; i < list.length; i++) {
        if (same(list[i])) return { list, index: i, entry: list[i] };
        const c = list[i];
        if (c.type === 'folder') { const r = walk(c.children); if (r) return r; }
      }
      return null;
    };
    for (const s of this.layoutSections ?? []) { const r = walk(s.children); if (r) return r; }
    return null;
  }

  saveLayout(reset = false) {
    if (!this.subjectId || !this.subjectName) return;
    if (reset && !confirm(this.translate.instant('TESTS_LIST.LAYOUT_CONFIRM_RESET'))) return;
    const layout = reset || !this.layoutSections?.length ? '' : JSON.stringify({ version: 1, sections: this.layoutSections });
    this.savingLayout = true;
    this.subjectsService.updateSubject(this.subjectId, {
      name: this.subjectName,
      description: this.subjectDescription ?? '',
      difficulty: this.subjectDifficulty,
      tests: this.subjectTestIds,
      crosswords: this.subjectCrosswordIds,
      graphs: this.subjectGraphIds,
      codingTasks: this.subjectCodingIds,
      articles: this.subjectArticleIds,
      layout
    }).subscribe({
      next: () => {
        this.savingLayout = false;
        this.layoutEditing = false;
        if (!layout) this.layoutSections = null;
        this.refreshPlaced();
      },
      error: () => { this.savingLayout = false; alert(this.translate.instant('TESTS_LIST.LAYOUT_SAVE_ERROR')); }
    });
  }
}
