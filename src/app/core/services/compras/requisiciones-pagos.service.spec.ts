import { TestBed } from '@angular/core/testing';

import { RequisicionesPagosService } from './requisiciones-pagos.service';

describe('RequisicionesPagosService', () => {
  let service: RequisicionesPagosService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RequisicionesPagosService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
