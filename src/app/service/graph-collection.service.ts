import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Environment } from '../../../environment';
import { GraphSummary } from './graph.service';

export interface GraphCollectionSummary {
  id: string;
  name: string;
  graphCount: number;
}

/** Editor view lists all graphs; the play view only the ones the player may open. */
export interface GraphCollection {
  id: string;
  name: string;
  graphs: GraphSummary[];
}

export interface GraphCollectionRequest {
  name: string;
  graphIds: string[];
}

@Injectable({ providedIn: 'root' })
export class GraphCollectionService {

  private readonly base = Environment.LOCALHOST_BASE_URL + 'api/v1/graph-collections';

  constructor(private http: HttpClient) {}

  list(): Observable<GraphCollectionSummary[]> {
    return this.http.get<GraphCollectionSummary[]>(this.base);
  }

  playable(): Observable<GraphCollectionSummary[]> {
    return this.http.get<GraphCollectionSummary[]>(`${this.base}/playable`);
  }

  get(id: string): Observable<GraphCollection> {
    return this.http.get<GraphCollection>(`${this.base}/${id}`);
  }

  play(id: string): Observable<GraphCollection> {
    return this.http.get<GraphCollection>(`${this.base}/${id}/play`);
  }

  create(request: GraphCollectionRequest): Observable<string> {
    return this.http.post<string>(this.base, request);
  }

  update(id: string, request: GraphCollectionRequest): Observable<string> {
    return this.http.put<string>(`${this.base}/${id}`, request);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
