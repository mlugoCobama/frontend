import { Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { SwalComprsServiceService } from 'src/app/core/services/compras/swal-comprs-service.service';
import { UsuariosService } from 'src/app/core/services/compras/usuarios.service';
import { VisorVolumetricosService } from 'src/app/core/services/volumetricos/visor-volumetricos.service';
import { VolumetricosExportService } from 'src/app/core/services/volumetricos/volumetricos-export-service.service';
import { PermisosService } from 'src/app/core/services/permisos.service';

@Component({
  selector: 'app-parser-volumetricos',
  templateUrl: './parser-volumetricos.component.html',
  styleUrl: './parser-volumetricos.component.css'
})
export class ParserVolumetricosComponent implements OnInit {
  form!: FormGroup;
  empresas: any[] = [];
  jsonPreview: any = null;
  uuidInvalidos: any[] = [];
  public rawEmpresas: any[] = [];
  public isParsing: boolean = false;
  public isSaving: boolean = false;
  public cargandoEmpresas: boolean = false;
  public pasoActual: 1 | 2 = 1;
  public mostrarUuidsInvalidos: boolean = false;
  public uuidReporte: any = null;

  @Input() idReporte: any = null;
  @Output() finished = new EventEmitter<any>();
  @ViewChild('archivoInput') archivoInput?: ElementRef<HTMLInputElement>;

  constructor(
    private fb: FormBuilder,
    private usuariosService: UsuariosService,
    private alertasService: SwalComprsServiceService,
    private volumetricos: VisorVolumetricosService,
    private exportService: VolumetricosExportService,
    private permisosService: PermisosService
  ) {}

  get isLoading(): boolean {
    return this.isParsing || this.isSaving;
  }

  get archivoSeleccionado(): File | null {
    return this.form?.get('archivo')?.value ?? null;
  }

  get empresaCoincide(): boolean {
    if (!this.jsonPreview) return true;
    const nombreEmpresa = this.findNombreGasera(this.form.get('empresa')?.value);
    return this.coincideEmpresa(this.jsonPreview.DescripcionInstalacion, nombreEmpresa);
  }

  ngOnInit(): void {
    this.form = this.fb.group({
      archivo: [null, Validators.required],
      formato: [''],
      empresa: ['', Validators.required],
    });

    this.getEmpresas();
  }

  irAPaso(paso: 1 | 2): void {
    if (paso === 2 && !this.jsonPreview) {
      return;
    }
    this.pasoActual = paso;
  }

  public limpiarDatos(): void {
    this.form.reset({
      archivo: null,
      formato: '',
      empresa: ''
    });
    this.jsonPreview = null;
    this.uuidInvalidos = [];
    this.uuidReporte = null;
    this.mostrarUuidsInvalidos = false;
    this.pasoActual = 1;
    if (this.archivoInput?.nativeElement) {
      this.archivoInput.nativeElement.value = '';
    }
  }

  onFileChange(event: any): void {
    this.jsonPreview = null;
    this.uuidInvalidos = [];
    this.uuidReporte = null;
    this.pasoActual = 1;
    const file = event.target.files?.[0];
    if (file) {
      this.form.patchValue({ archivo: file });
    }
  }

  /**
   * Recupera el catalogo de empresas (Select empresa)
   */
  public getEmpresas(): void {
    this.cargandoEmpresas = true;
    this.usuariosService.getEmpresas().subscribe(
      (response) => {
        if (response) {
          const rawData = response.data || [];
          const intercompaniasExcluidas = [200, 119, 201, 700, 333];
          this.rawEmpresas = rawData.filter((objeto: any) => {
            const noEsAgencia = objeto.isAgencia === false;
            const noEsIntercompaniaExcluida = !intercompaniasExcluidas.includes(objeto.intercompania);
            return noEsAgencia && noEsIntercompaniaExcluida;
          });
        } else {
          this.alertasService.mostrarAlerta('Error', response.message, 'error', 'danger');
        }
        this.cargandoEmpresas = false;
      },
      (error) => {
        this.alertasService.mostrarAlerta('Error', `Error fetching data: ${error}`, 'error', 'danger');
        this.cargandoEmpresas = false;
      }
    );
  }

  public findNombreGasera(intercompania: string) {
    return this.rawEmpresas.find((item) => item.intercompania === +intercompania)?.name;
  }

  coincideEmpresa(cadenaOriginal: string, cadenaBuscada: string): boolean {
    if (!cadenaOriginal || !cadenaBuscada) return false;

    const normalizar = (texto: string) =>
      texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

    return normalizar(cadenaOriginal).includes(normalizar(cadenaBuscada));
  }

  generarArchivo(): void {
    this.uuidReporte = null;
    if (this.form.invalid) {
      this.alertasService.mostrarAlerta('Error', 'Debes llenar todos los campos', 'error', 'danger');
      this.form.markAllAsTouched();
      return;
    }

    this.isParsing = true;
    const formData = new FormData();
    formData.append('file', this.form.get('archivo')?.value);

    this.volumetricos.parse(formData).subscribe({
      next: (resp) => {
        this.uuidReporte = resp.headers.get('X-Report-UUID');
        this.jsonPreview = resp.body.json;
        this.uuidInvalidos = resp.body.uuidInvalidos || [];
        this.mostrarUuidsInvalidos = false;
        this.isParsing = false;
        this.pasoActual = 2;
        this.alertasService.mostrarAlerta('Listo', 'Archivo Generado Correctamente', 'success', 'success');
      },
      error: (err) => {
        this.alertasService.mostrarAlerta('Error', err, 'error', 'danger');
        console.log(err);
        this.isParsing = false;
      }
    });
  }

  public async guardar(): Promise<void> {
    if (this.form.invalid) {
      this.alertasService.mostrarAlerta('Error', 'Debes llenar todos los campos', 'error', 'danger');
      this.form.markAllAsTouched();
      return;
    }

    const nombreEmpresa = this.findNombreGasera(this.form.get('empresa')?.value);
    const descInstalacion = this.jsonPreview?.DescripcionInstalacion;
    if (!this.coincideEmpresa(descInstalacion, nombreEmpresa)) {
      const confirmado = await this.alertasService.mostrarConfirmacion(
        'Advertencia de empresa',
        'Al parecer el reporte no coincide con la empresa seleccionada. ¿Deseas continuar?'
      );

      if (!confirmado) {
        return;
      }
    }

    this.isSaving = true;
    const formData = this.buildSaveFormData();

    this.volumetricos.store(formData).subscribe({
      next: (resp) => {
        if (resp.success) {
          this.alertasService.mostrarAlerta('Listo', 'Archivo Guardado Correctamente', 'success', 'success');
          this.limpiarDatos();
        } else {
          this.alertasService.mostrarAlerta('Error', 'Ocurrio un error al guardar los datos', 'error', 'danger');
        }
        this.isSaving = false;
      },
      error: (err) => {
        console.log(err);
        this.alertasService.mostrarAlerta('Error', `Ocurrio un error al guardar: ${err}`, 'error', 'danger');
        this.isSaving = false;
      }
    });
  }

  public update(): void {
    if (this.form.invalid) {
      this.alertasService.mostrarAlerta('Error', 'Debes llenar todos los campos', 'error', 'danger');
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    const formData = this.buildSaveFormData();
    formData.append('_method', 'PUT');

    this.volumetricos.update(this.idReporte, formData).subscribe({
      next: (resp) => {
        if (resp.success) {
          this.alertasService.mostrarAlerta('Listo', 'Archivo Guardado Correctamente', 'success', 'success');
          this.limpiarDatos();
          this.jsonPreview = resp;
          this.finished.emit();
        } else {
          this.alertasService.mostrarAlerta('Error', 'Ocurrio un error al guardar los datos', 'error', 'danger');
          this.limpiarDatos();
        }
        this.isSaving = false;
      },
      error: (err) => {
        console.log(err);
        this.alertasService.mostrarAlerta('Error', `Ocurrio un error al actualizar: ${err}`, 'error', 'danger');
        this.isSaving = false;
      }
    });
  }

  private buildSaveFormData(): FormData {
    const formData = new FormData();
    formData.append('archivo', this.form.get('archivo')?.value);
    formData.append('empresa', this.form.get('empresa')?.value);
    formData.append('formato', this.form.get('formato')?.value);
    formData.append('tipo', this.jsonPreview.ClaveInstalacion);
    formData.append('descripcion', this.jsonPreview.DescripcionInstalacion);
    formData.append('fecha_reporte', this.jsonPreview.FechaYHoraReporteMes);
    formData.append('uuid_plantilla', this.uuidReporte ?? '');
    return formData;
  }

  descargarJson(): void {
    this.exportService.descargarJson(this.jsonPreview, this.uuidReporte);
  }

  descargarXml(): void {
    this.exportService.descargarXml(this.jsonPreview, this.uuidReporte);
  }

  descargarPdf(): void {
    this.exportService.descargarReporte(this.jsonPreview, this.uuidReporte);
  }

  tienePermiso(permiso: string = null): boolean {
    if (!permiso) return true;
    return this.permisosService.tienePermiso(permiso);
  }
}
