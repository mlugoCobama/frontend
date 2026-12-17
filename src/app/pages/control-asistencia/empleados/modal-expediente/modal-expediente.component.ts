import { Component, EventEmitter, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { SwalComprsServiceService } from 'src/app/core/services/compras/swal-comprs-service.service';
import { EmpleadosService } from 'src/app/core/services/control-asistencia/empleados.service';

export type DocumentoKey =
  | 'constancia_situacion_fiscal' | 'curriculum' | 'titulo_cedula' | 'credito_infonavit' | 'credito_fonacot'
  | 'ine' | 'curp' | 'acta_nacimiento'  | 'carta_recomendacion' | 'certificado_medico'
  | 'comprobante_domicilio'  | 'solicitud_empleo' | 'comprobante_estudio' | 'fotografia'
  | 'contrato' | 'numero_imss' | 'licencia_manejo' | 'cartilla_snm' | 'carta_no_ap' | 'carta_liberacion';

export interface DocumentoConfig {
  key: DocumentoKey;
  label: string;
  descripcion: string;
}

@Component({
  selector: 'app-modal-expediente',
  templateUrl: './modal-expediente.component.html',
  styleUrl: './modal-expediente.component.css'
})
export class ModalExpedienteComponent implements OnInit, OnDestroy {
  public event: EventEmitter<any> = new EventEmitter();
  public modalCerrado: EventEmitter<void> = new EventEmitter();

  public empleado: any;
  public expedienteForm!: FormGroup;
  public isLoading = false;
  public sending = false;

  public readonly maxFileSizeBytes = 5 * 1024 * 1024; // 5 MB
  public readonly allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];

  public readonly documentos: DocumentoConfig[] = [
    {
      key: 'numero_imss',
      label: 'Número de IMSS digital del portal',
      descripcion: 'PDF o imagen (máx. 5 MB)'
    },
    {
      key: 'constancia_situacion_fiscal',
      label: 'Constancia de Situación Fiscal',
      descripcion: 'PDF o imagen (máx. 5 MB)'
    },
    {
      key: 'ine',
      label: 'IFE O INE VIGENTE',
      descripcion: 'Identificación oficial vigente (máx. 5 MB)'
    },
    {
      key: 'curp',
      label: 'CURP DIGITAL',
      descripcion: 'Formato actualizado en PDF o imagen (máx. 5 MB)'
    },
    {
      key: 'acta_nacimiento',
      label: 'Acta de Nacimiento',
      descripcion: 'PDF o imagen legible (máx. 5 MB)'
    },
    {
      key: 'solicitud_empleo',
      label: 'Solicitud de Empleo',
      descripcion: 'Solicitud elaborada y firmada (máx. 5 MB)'
    },
    {
      key: 'curriculum',
      label: 'Currículum Actualizado',
      descripcion: 'CV actualizado en PDF (máx. 5 MB)'
    },
    {
      key: 'carta_recomendacion',
      label: 'Carta de Recomendación',
      descripcion: 'Laboral o personal en PDF o imagen (máx. 5 MB)'
    },
    {
      key: 'comprobante_estudio',
      label: 'Comprobante de Estudios Oficial',
      descripcion: 'Certificado o constancia del último grado (máx. 5 MB)'
    },
    {
      key: 'titulo_cedula',
      label: 'Título y Cédula Profesional',
      descripcion: 'PDF o imagen por ambos lados (máx. 5 MB)'
    },
    {
      key: 'licencia_manejo',
      label: 'Licencia de Manejo',
      descripcion: 'Licencia vigente por ambos lados (máx. 5 MB)'
    },
    {
      key: 'cartilla_snm',
      label: 'Cartilla y Liberacion de SMN',
      descripcion: 'PDF o imagen (máx. 5 MB)'
    },
        {
      key: 'comprobante_domicilio',
      label: 'Comprobante de Domicilio',
      descripcion: 'Recibo no mayor a 3 meses (máx. 5 MB)'
    },
    {
      key: 'certificado_medico',
      label: 'Certificado Médico',
      descripcion: 'Vigencia reciente en PDF o imagen (máx. 5 MB)'
    },

    {
      key: 'fotografia',
      label: '1 Fotografía',
      descripcion: 'Imagen reciente tamaño infantil o credencial (máx. 5 MB)'
    },
    {
      key: 'carta_no_ap',
      label: 'Carta de No Antecedentes Penales',
      descripcion: 'PDF o imagen vigente (máx. 5 MB)'
    },
    {
      key: 'credito_infonavit',
      label: 'Aviso de Retención INFONAVIT',
      descripcion: 'PDF o imagen en caso de contar con crédito (máx. 5 MB)'
    },
    {
      key: 'credito_fonacot',
      label: 'Aviso de Retención FONACOT',
      descripcion: 'PDF o imagen en caso de contar con crédito (máx. 5 MB)'
    },
    {
      key: 'carta_liberacion',
      label: 'Carta de Liberación',
      descripcion: 'Documento de liberación en PDF o imagen (máx. 5 MB)'
    },
    {
      key: 'contrato',
      label: 'Contrato',
      descripcion: 'Contrato laboral firmado (máx. 5 MB)'
    },
  ];

  public documentosGuardados: Record<DocumentoKey, string | null> = {
    constancia_situacion_fiscal :null,
    curriculum : null,
    titulo_cedula : null,
    credito_infonavit : null,
    credito_fonacot : null,
    ine :null,
    curp :null,
    acta_nacimiento :null,
    carta_recomendacion :null,
    certificado_medico :null,
    comprobante_domicilio :null,
    solicitud_empleo :null,
    comprobante_estudio :null,
    fotografia :null,
    contrato :null,
    numero_imss :null,
    licencia_manejo :null,
    cartilla_snm :null,
    carta_no_ap :null,
    carta_liberacion :null,
  };

  public archivosSeleccionados: Partial<Record<DocumentoKey, File>> = {};
  private objectUrls: Partial<Record<DocumentoKey, string>> = {};

  public vistaPrevia: {
    key: DocumentoKey;
    label: string;
    rawUrl: string;
    safeUrl: SafeResourceUrl;
    esImagen: boolean;
  } | null = null;

  constructor(
    public modalRef: BsModalRef,
    private fb: FormBuilder,
    private sanitizer: DomSanitizer,
    private alerta: SwalComprsServiceService,
    private empleadosService: EmpleadosService
  ) {}

  ngOnInit(): void {
    this.buildForm();
    this.cargarDesdeEmpleado();
    this.cargarExpediente();
  }

  ngOnDestroy(): void {
    Object.values(this.objectUrls).forEach((url) => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    });
  }

  private buildForm(): void {
    this.expedienteForm = this.fb.group({
    constancia_situacion_fiscal :[null],
    curriculum : [null],
    titulo_cedula : [null],
    credito_infonavit : [null],
    credito_fonacot : [null],
    ine :[null],
    curp :[null],
    acta_nacimiento :[null],
    carta_recomendacion :[null],
    certificado_medico :[null],
    comprobante_domicilio :[null],
    solicitud_empleo :[null],
    comprobante_estudio :[null],
    fotografia :[null],
    contrato :[null],
    numero_imss :[null],
    licencia_manejo :[null],
    cartilla_snm :[null],
    carta_no_ap :[null],
    carta_liberacion :[null],
    });
  }

  get f() {
    return this.expedienteForm.controls;
  }

  get documentosCargadosCount(): number {
    return this.documentos.filter((doc) => this.tieneDocumento(doc.key)).length;
  }

  get porcentajeCompletado(): number {
    return Math.round((this.documentosCargadosCount / this.documentos.length) * 100);
  }

  get tieneNuevosArchivos(): boolean {
    return Object.keys(this.archivosSeleccionados).length > 0;
  }

  private cargarDesdeEmpleado(): void {
    const source = this.empleado?.expediente || this.empleado;
    if (!source) return;

    this.documentos.forEach(({ key }) => {
      if (source[key]) {
        this.documentosGuardados[key] = source[key];
      }
    });
  }

  private cargarExpediente(): void {
    if (!this.empleado?.id) return;

    this.isLoading = true;
    this.empleadosService.getExpediente(this.empleado.id).subscribe({
      next: (response) => {
        const data = response?.data ?? response;
        if (data) {
          this.documentos.forEach(({ key }) => {
            if (data[key]) {
              this.documentosGuardados[key] = data[key];
            }
          });
        }
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  public onFileChange(event: Event, key: DocumentoKey): void {
    const input = event.target as HTMLInputElement;
    const control = this.expedienteForm.get(key);

    if (!input?.files || input.files.length === 0) {
      this.limpiarArchivoLocal(key);
      control?.setValue(null);
      control?.setErrors(null);
      return;
    }

    const file = input.files[0];

    if (!this.allowedTypes.includes(file.type)) {
      this.limpiarArchivoLocal(key);
      input.value = '';
      control?.setValue(null);
      control?.setErrors({ invalidType: true });
      control?.markAsTouched();
      return;
    }

    if (file.size > this.maxFileSizeBytes) {
      this.limpiarArchivoLocal(key);
      input.value = '';
      control?.setValue(null);
      control?.setErrors({ maxSize: true });
      control?.markAsTouched();
      return;
    }

    this.limpiarArchivoLocal(key);
    this.archivosSeleccionados[key] = file;
    this.objectUrls[key] = URL.createObjectURL(file);

    control?.setErrors(null);
    control?.setValue(file);
    control?.markAsTouched();

    if (this.vistaPrevia?.key === key) {
      this.verDocumento(key);
    }
  }

  public clearFile(key: DocumentoKey, inputRef: HTMLInputElement): void {
    inputRef.value = '';
    this.limpiarArchivoLocal(key);

    const control = this.expedienteForm.get(key);
    control?.setValue(null);
    control?.setErrors(null);

    if (this.vistaPrevia?.key === key) {
      if (this.documentosGuardados[key]) {
        this.verDocumento(key);
      } else {
        this.cerrarVistaPrevia();
      }
    }
  }

  private limpiarArchivoLocal(key: DocumentoKey): void {
    if (this.objectUrls[key]) {
      URL.revokeObjectURL(this.objectUrls[key]!);
      delete this.objectUrls[key];
    }
    delete this.archivosSeleccionados[key];
  }

  public tieneDocumento(key: DocumentoKey): boolean {
    return Boolean(this.archivosSeleccionados[key] || this.documentosGuardados[key]);
  }

  public verDocumento(key: DocumentoKey): void {
    const doc = this.documentos.find((d) => d.key === key);
    const localFile = this.archivosSeleccionados[key];
    const localUrl = this.objectUrls[key];
    const savedUrl = this.documentosGuardados[key];

    const rawUrl = localUrl || savedUrl;
    if (!rawUrl || !doc) return;

    const esImagen = localFile
      ? localFile.type.startsWith('image/')
      : /\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i.test(rawUrl);

    this.vistaPrevia = {
      key,
      label: doc.label,
      rawUrl,
      safeUrl: this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl),
      esImagen
    };
  }

  public abrirEnNuevaPestana(url: string): void {
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  public cerrarVistaPrevia(): void {
    this.vistaPrevia = null;
  }

  public save(): void {
    if (this.expedienteForm.invalid) {
      this.expedienteForm.markAllAsTouched();
      this.alerta.mostrarAlerta('Error', 'Revisa los archivos seleccionados.', 'warning', 'warning');
      return;
    }

    if (!this.tieneNuevosArchivos) {
      this.alerta.mostrarAlerta('Aviso', 'Selecciona al menos un documento para cargar.', 'info', 'info');
      return;
    }

    const formData = new FormData();
    if (this.empleado?.id) {
      formData.append('empleado_id', String(this.empleado.id));
    }

    this.documentos.forEach(({ key }) => {
      const file = this.archivosSeleccionados[key];
      if (file) {
        formData.append(key, file, file.name);
      }
    });

    this.sending = true;
    this.empleadosService.saveExpediente(this.empleado?.id, formData).subscribe({
      next: (response) => {
        this.sending = false;
        if (response?.success === false) {
          this.alerta.mostrarAlerta('Error', response?.message || 'No se pudo guardar el expediente.', 'warning', 'warning');
          return;
        }
        this.alerta.mostrarAlerta('Guardado', 'Expediente actualizado correctamente.', 'success', 'success');
        this.event.emit(response);
        this.cerrarModal();
      },
      error: (error) => {
        this.sending = false;
        const message = error?.error?.message || error?.message || 'Error al guardar el expediente.';
        this.alerta.mostrarAlerta('Error', message, 'error', 'danger');
      }
    });
  }

  public cerrarModal(): void {
    this.modalCerrado.emit();
    this.modalRef.hide();
  }
}
