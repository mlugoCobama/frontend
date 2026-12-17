import { Component, EventEmitter, inject, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { PermisosService } from 'src/app/core/services/permisos.service';

export interface FormRequisicionPagoValue {
  empresa: string | number;
  fechaProgramadaPago: string;
  institucionFinanciera: string;
  cuentaContable: string;
  observacionesTesoreria: string;
}

export interface EmpresaOpcion {
  id?: number | string;
  nombre?: string;
  name?: string;
  intercompania?: string | number;
  permiso?: string;
}

@Component({
  selector: 'app-form-requisicion-pago',
  templateUrl: './form-requisicion-pago.component.html',
  styleUrls: ['./form-requisicion-pago.component.css']
})
export class FormRequisicionPagoComponent implements OnInit, OnChanges {
  @Input() empresas: Array<EmpresaOpcion | string> = [];
  @Input() guardando = false;
  @Input() puedeSeleccionarEmpresa = true;
  @Input() empresaDefault: string | number | null = '';
  @Input() nombreEmpresaActiva = '';

  @Output() guardar = new EventEmitter<FormRequisicionPagoValue>();
  @Output() empresaCambio = new EventEmitter<string | number>();

  private fb = inject(FormBuilder);
  private permisosService = inject(PermisosService);

  form: FormGroup = this.fb.group({
    empresa: [null, Validators.required],
    fechaProgramadaPago: ['', Validators.required],
    institucionFinanciera: ['', Validators.required],
    cuentaContable: ['', Validators.required],
    observacionesTesoreria: ['']
  });

  ngOnInit(): void {
    this.aplicarEmpresaDefault();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['empresaDefault'] || changes['puedeSeleccionarEmpresa']) {
      this.aplicarEmpresaDefault();
    }
  }

  private aplicarEmpresaDefault(): void {
    const valorDefault = this.empresaDefault ?? '';
    const valorActual = this.form.get('empresa')?.value;

    if (!this.puedeSeleccionarEmpresa || !valorActual) {
      this.form.patchValue({ empresa: valorDefault }, { emitEvent: false });
    }
  }

  onEmpresaChange(): void {
    const empresa = this.puedeSeleccionarEmpresa
      ? this.form.get('empresa')?.value
      : (this.empresaDefault ?? '');
    this.empresaCambio.emit(empresa);
  }

  onSubmit(): void {
    if (!this.puedeSeleccionarEmpresa) {
      this.form.patchValue({ empresa: this.empresaDefault ?? '' }, { emitEvent: false });
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardar.emit(this.form.getRawValue() as FormRequisicionPagoValue);
  }

  getEmpresaValue(emp: EmpresaOpcion | string): string | number {
    if (typeof emp === 'string') {
      return emp;
    }
    return emp.intercompania ?? emp.id ?? emp.nombre ?? emp.name ?? '';
  }

  getEmpresaLabel(emp: EmpresaOpcion | string): string {
    if (typeof emp === 'string') {
      return emp;
    }
    return emp.name ?? emp.nombre ?? '';
  }

  tienePermisoEmpresa(emp: EmpresaOpcion | string): boolean {
    if (typeof emp === 'string' || !emp.permiso) {
      return true;
    }
    return this.permisosService.tienePermiso(emp.permiso);
  }

  compararEmpresa(a: any, b: any): boolean {
    if (a === null || a === undefined || b === null || b === undefined) {
      return a === b;
    }
    return String(a) === String(b);
  }

  isInvalid(campo: string): boolean {
    const control = this.form.get(campo);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  resetForm(): void {
    this.form.reset({
      empresa: this.empresaDefault ?? '',
      fechaProgramadaPago: '',
      institucionFinanciera: '',
      cuentaContable: '',
      observacionesTesoreria: ''
    });
  }

  public tienePermiso(permiso: string = ''): boolean {
    if (!permiso) return true;
    return this.permisosService.tienePermiso(permiso);
  }
}
