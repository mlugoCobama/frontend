import { Component, EventEmitter, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { PermisosService } from 'src/app/core/services/permisos.service';
import { SwalComprsServiceService } from 'src/app/core/services/compras/swal-comprs-service.service';
import { RequisicionesPagosService } from 'src/app/core/services/compras/requisiciones-pagos.service';

export interface EntradaPagoPayload {
  intercompania: string | number;
  descripcion: string;
  beneficiario: string;
  banco: string;
  cuenta: string;
  linea_captura: string | null;
  importe: number;
  factura_pdf: File;
  factura_xml: File;
  es_recuperable: boolean;
}

@Component({
  selector: 'app-modal-entrada-pago',
  templateUrl: './modal-entrada-pago.component.html',
  styleUrls: ['./modal-entrada-pago.component.css']
})
export class ModalEntradaPagoComponent implements OnInit {
  public modalRef = inject(BsModalRef);
  private fb = inject(FormBuilder);
  private alerta = inject(SwalComprsServiceService);
  private permisosService = inject(PermisosService);
  private requisicionesPagosService = inject(RequisicionesPagosService);

  // Recibidos vía initialState de BsModalService
  public empresas: any[] = [];
  public empresaDefault: string | number | null = '';
  public puedeSeleccionarEmpresa = true;
  public nombreEmpresaActiva = '';

  public guardado = new EventEmitter<any>();
  public sending = false;
  public form!: FormGroup;

  public facturaPdf: File | null = null;
  public facturaXml: File | null = null;

  ngOnInit(): void {
    this.buildForm();
  }

  private buildForm(): void {
    this.form = this.fb.group({
      intercompania: [this.empresaDefault ?? '', Validators.required],
      descripcion: ['', [Validators.required, Validators.maxLength(500)]],
      beneficiario: ['', [Validators.required, Validators.maxLength(200)]],
      banco: ['', [Validators.required, Validators.maxLength(100)]],
      cuenta: ['', [Validators.required, Validators.maxLength(50)]],
      linea_captura: ['', Validators.maxLength(100)],
      importe: [null, [Validators.required, Validators.min(0.01)]],
      factura_pdf: [null, Validators.required],
      factura_xml: [null, Validators.required],
      es_recuperable: [false]
    });
  }

  get f() {
    return this.form.controls;
  }

  public isInvalid(campo: string): boolean {
    const control = this.form.get(campo);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  public tienePermiso(permiso: string = ''): boolean {
    if (!permiso) return true;
    return this.permisosService.tienePermiso(permiso);
  }

  public compararIntercompania(a: any, b: any): boolean {
    if (a === null || a === undefined || b === null || b === undefined) {
      return a === b;
    }
    return String(a) === String(b);
  }

  public onPdfSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.facturaPdf = input.files && input.files.length > 0 ? input.files[0] : null;
    this.form.patchValue({ factura_pdf: this.facturaPdf });
    this.form.get('factura_pdf')?.markAsTouched();
  }

  public onXmlSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.facturaXml = input.files && input.files.length > 0 ? input.files[0] : null;
    this.form.patchValue({ factura_xml: this.facturaXml });
    this.form.get('factura_xml')?.markAsTouched();
  }

  public limpiarPdf(input?: HTMLInputElement): void {
    this.facturaPdf = null;
    if (input) {
      input.value = '';
    }
    this.form.patchValue({ factura_pdf: null });
    this.form.get('factura_pdf')?.markAsTouched();
  }

  public limpiarXml(input?: HTMLInputElement): void {
    this.facturaXml = null;
    if (input) {
      input.value = '';
    }
    this.form.patchValue({ factura_xml: null });
    this.form.get('factura_xml')?.markAsTouched();
  }

  public cerrarModal(): void {
    this.modalRef.hide();
  }

  public guardar(): void {
    if (!this.puedeSeleccionarEmpresa) {
      this.form.patchValue({ intercompania: this.empresaDefault ?? '' });
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.alerta.mostrarAlerta(
        'Formulario incompleto',
        'Por favor completa todos los campos obligatorios.',
        'warning',
        'warning'
      );
      return;
    }

    const raw = this.form.getRawValue();
    const esRecuperable = !!raw.es_recuperable;

    const payload: EntradaPagoPayload = {
      intercompania: raw.intercompania,
      descripcion: (raw.descripcion || '').trim(),
      beneficiario: (raw.beneficiario || '').trim(),
      banco: (raw.banco || '').trim(),
      cuenta: (raw.cuenta || '').trim(),
      linea_captura: (raw.linea_captura || '').trim() || null,
      importe: Number(raw.importe),
      factura_pdf: this.facturaPdf!,
      factura_xml: this.facturaXml!,
      es_recuperable: esRecuperable
    };

    this.sending = true;
    this.requisicionesPagosService.storeSolicitudPago(payload).subscribe({
      next: (response) => {
        this.sending = false;
        this.alerta.mostrarAlerta(
          'Éxito',
          response?.message || 'Solicitud de pago registrada correctamente.',
          'success',
          'success'
        );
        this.guardado.emit(response);
        this.cerrarModal();
      },
      error: (error) => {
        this.sending = false;
        console.error('Error al registrar solicitud de pago:', error);
        const mensaje =
          error?.error?.message ||
          error?.message ||
          'Ocurrió un error al registrar la solicitud de pago.';
        this.alerta.mostrarAlerta('Error', mensaje, 'error', 'danger');
      }
    });
  }
}
