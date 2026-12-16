import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  CurrentPrice, DaySummary, HourlyResponse, HistoryResponse,
  AreaComparison, ElectricityArea, SmartShiftRequest, SmartShiftRecommendation
} from '../models/price.models';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PriceApiService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  getCurrentPrice(area: string): Observable<CurrentPrice | null> {
    return this.http.get<CurrentPrice>(`${this.base}/prices/current`, {
      params: new HttpParams().set('area', area)
    }).pipe(catchError(() => of(null)));
  }

  getHourlyPrices(area: string, date?: string): Observable<HourlyResponse | null> {
    let params = new HttpParams().set('area', area);
    if (date) params = params.set('date', date);
    return this.http.get<HourlyResponse>(`${this.base}/prices/hourly`, { params })
      .pipe(catchError(() => of(null)));
  }

  getDaySummary(area: string, date?: string): Observable<DaySummary | null> {
    let params = new HttpParams().set('area', area);
    if (date) params = params.set('date', date);
    return this.http.get<DaySummary>(`${this.base}/prices/summary`, { params })
      .pipe(catchError(() => of(null)));
  }

  getTomorrowSummary(area: string): Observable<DaySummary | null> {
    const params = new HttpParams().set('area', area).set('date', 'tomorrow');
    return this.http.get<DaySummary>(`${this.base}/prices/summary`, { params })
      .pipe(catchError(() => of(null)));
  }

  getHistory(area: string, from: string, to: string): Observable<HistoryResponse | null> {
    const params = new HttpParams().set('area', area).set('from', from).set('to', to);
    return this.http.get<HistoryResponse>(`${this.base}/prices/history`, { params })
      .pipe(catchError(() => of(null)));
  }

  getAreaComparison(): Observable<AreaComparison[]> {
    return this.http.get<AreaComparison[]>(`${this.base}/prices/areas/comparison`)
      .pipe(catchError(() => of([])));
  }

  getAreas(): Observable<ElectricityArea[]> {
    return this.http.get<ElectricityArea[]>(`${this.base}/areas`)
      .pipe(catchError(() => of([])));
  }

  getSmartShiftRecommendation(req: SmartShiftRequest): Observable<SmartShiftRecommendation | null> {
    return this.http.post<SmartShiftRecommendation>(`${this.base}/smart-shift/recommendations`, req)
      .pipe(catchError(() => of(null)));
  }
}
