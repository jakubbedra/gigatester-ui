import { Component, OnInit } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { GraphService, GraphSummary } from '../../service/graph.service';
import { GraphCollectionService, GraphCollectionSummary } from '../../service/graph-collection.service';

@Component({
  selector: 'app-graph-collections',
  templateUrl: './graph-collections.component.html',
  styleUrls: ['./graph-collections.component.css']
})
export class GraphCollectionsComponent implements OnInit {

  collections: GraphCollectionSummary[] = [];
  allGraphs: GraphSummary[] = [];
  loading = true;

  // Editor modal
  editorOpen = false;
  editingId: string | null = null;
  name = '';
  selected: GraphSummary[] = [];
  pickId = '';
  saving = false;
  error: string | null = null;

  constructor(
    private collectionService: GraphCollectionService,
    private graphService: GraphService,
    private translate: TranslateService
  ) {}

  ngOnInit() {
    this.load();
    this.graphService.getGraphs().subscribe(g => this.allGraphs = g);
  }

  load() {
    this.collectionService.list().subscribe({
      next: c => { this.collections = c; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  /** Graphs not yet in this collection. */
  get available(): GraphSummary[] {
    const used = new Set(this.selected.map(g => g.id));
    return this.allGraphs.filter(g => !used.has(g.id));
  }

  openNew() {
    this.editingId = null;
    this.name = '';
    this.selected = [];
    this.pickId = '';
    this.error = null;
    this.editorOpen = true;
  }

  openEdit(c: GraphCollectionSummary) {
    this.collectionService.get(c.id).subscribe(full => {
      this.editingId = full.id;
      this.name = full.name;
      this.selected = [...full.graphs];
      this.pickId = '';
      this.error = null;
      this.editorOpen = true;
    });
  }

  closeEditor() {
    this.editorOpen = false;
  }

  addPicked() {
    const g = this.allGraphs.find(x => x.id === this.pickId);
    if (g) this.selected = [...this.selected, g];
    this.pickId = '';
  }

  remove(index: number) {
    this.selected = this.selected.filter((_, i) => i !== index);
  }

  move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= this.selected.length) return;
    const copy = [...this.selected];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    this.selected = copy;
  }

  save() {
    if (!this.name.trim()) { this.error = this.translate.instant('GRAPH_COLLECTIONS.NEED_NAME'); return; }
    this.saving = true;
    this.error = null;
    const request = { name: this.name.trim(), graphIds: this.selected.map(g => g.id) };
    const call = this.editingId
      ? this.collectionService.update(this.editingId, request)
      : this.collectionService.create(request);
    call.subscribe({
      next: () => { this.saving = false; this.editorOpen = false; this.load(); },
      error: () => { this.saving = false; this.error = this.translate.instant('GRAPH_COLLECTIONS.ERR_SAVE'); }
    });
  }

  deleteCollection(c: GraphCollectionSummary) {
    if (!confirm(this.translate.instant('GRAPH_COLLECTIONS.CONFIRM_DELETE'))) return;
    this.collectionService.delete(c.id).subscribe(() => this.load());
  }
}
