import { Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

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
}

@Component({
  selector: 'app-form-requisicion-pago',
  templateUrl: './form-requisicion-pago.component.html',
  styleUrls: ['./form-requisicion-pago.component.css']
})
export class FormRequisicionPagoComponent {
  @Input() empresas: Array<EmpresaOpcion | string> = [];
  @Input() guardando = false;

  @Output() guardar = new EventEmitter<FormRequisicionPagoValue>();
  @Output() empresaCambio = new EventEmitter<string | number>();

  private fb = inject(FormBuilder);

  form: FormGroup = this.fb.group({
    empresa: [null, Validators.required],
    fechaProgramadaPago: ['', Validators.required],
    institucionFinanciera: ['', Validators.required],
    cuentaContable: ['', Validators.required],
    observacionesTesoreria: ['']
  });

  onEmpresaChange(): void {
    const empresa = this.form.get('empresa')?.value;
    this.empresaCambio.emit(empresa);
  }

  onSubmit(): void {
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
    return emp.id ?? emp.intercompania ?? emp.nombre ?? emp.name ?? '';
  }

  getEmpresaLabel(emp: EmpresaOpcion | string): string {
    if (typeof emp === 'string') {
      return emp;
    }
    return emp.nombre ?? emp.name ?? '';
  }

  isInvalid(campo: string): boolean {
    const control = this.form.get(campo);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  resetForm(): void {
    this.form.reset({
      empresa: null,
      fechaProgramadaPago: '',
      institucionFinanciera: '',
      cuentaContable: '',
      observacionesTesoreria: ''
    });
  }
}
