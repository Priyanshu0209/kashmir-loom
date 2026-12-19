import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Address } from '../models/shop.model';
import { ApiService } from './api.service';

/** Saved delivery addresses for the signed-in shopper. */
@Injectable({ providedIn: 'root' })
export class AddressService {
  private api = inject(ApiService);

  list(): Observable<Address[]> {
    return this.api
      .get<{ items: Record<string, unknown>[] } | Record<string, unknown>[]>('/addresses')
      .pipe(map(res => {
        const items = Array.isArray(res) ? res : (res.items ?? []);
        return items.map(raw => this.normalise(raw));
      }));
  }

  create(address: Address): Observable<Address> {
    return this.api
      .post<Record<string, unknown>>('/addresses', address)
      .pipe(map(raw => this.normalise(unwrap(raw))));
  }

  update(id: string | number, address: Address): Observable<Address> {
    return this.api
      .patch<Record<string, unknown>>(`/addresses/${encodeURIComponent(String(id))}`, address)
      .pipe(map(raw => this.normalise(unwrap(raw))));
  }

  remove(id: string | number): Observable<unknown> {
    return this.api.delete(`/addresses/${encodeURIComponent(String(id))}`);
  }

  private normalise(raw: Record<string, unknown>): Address {
    return {
      id: raw['id'] as string | number | undefined,
      fullName: String(raw['fullName'] ?? raw['name'] ?? ''),
      phone: String(raw['phone'] ?? ''),
      line1: String(raw['line1'] ?? ''),
      line2: raw['line2'] ? String(raw['line2']) : undefined,
      city: String(raw['city'] ?? ''),
      state: String(raw['state'] ?? ''),
      pincode: String(raw['pincode'] ?? ''),
      isDefault: Boolean(raw['isDefault']),
    };
  }
}

function unwrap(raw: Record<string, unknown>): Record<string, unknown> {
  const inner = raw?.['address'];
  return inner && typeof inner === 'object' ? (inner as Record<string, unknown>) : raw;
}
