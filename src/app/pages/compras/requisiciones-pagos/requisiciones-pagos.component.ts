import { Component, inject, OnInit } from '@angular/core';
import { RequisicionesPagosService } from 'src/app/core/services/compras/requisiciones-pagos.service';
import { FormRequisicionPagoValue } from './form-requisicion-pago/form-requisicion-pago.component';
import { UsuariosService } from 'src/app/core/services/compras/usuarios.service';
import { SwalComprsServiceService } from 'src/app/core/services/compras/swal-comprs-service.service';
import { PermisosService } from 'src/app/core/services/permisos.service';
import {
  CrearRequisicionPagoPayload,
  RequisicionPago,
  RequisicionPagoCorte,
  RequisicionPagoFila
} from 'src/app/core/models/compras/requisicion-pago';


@Component({
  selector: 'app-requisiciones-pagos',
  templateUrl: './requisiciones-pagos.component.html',
  styleUrls: ['./requisiciones-pagos.component.css']
})
export class RequisicionesPagosComponent implements OnInit {
  private requisicionPagoService = inject(RequisicionesPagosService);
  private usuariosService = inject(UsuariosService);
  private alertasService = inject(SwalComprsServiceService);
  private permisosService = inject(PermisosService);

  public rawEmpresas: any[] = [];
  public filtroEmpresa: string | null = null;

  public vista: 'listado' | 'nuevo' | 'detalle' = 'listado';

  // Listado de cortes / requisiciones guardadas
  public cortesOriginales: RequisicionPagoCorte[] = [];
  public cortesGuardados: RequisicionPagoCorte[] = [];
  public isLoadCortes = false;

  // Detalle de corte seleccionado
  public corteSeleccionado: RequisicionPagoCorte | null = null;
  public detalleCorte: RequisicionPago[] = [];
  public isLoadDetalle = false;

  // Pantalla de nueva requisición (pagos pendientes)
  public datosIniciales: RequisicionPago[] = [];
  public seleccionados: RequisicionPagoFila[] = [];
  public empresaSeleccionada: string | number = '';
  public isLoad = false;
  public guardando = false;

  ngOnInit(): void {
    this.getEmpresas();
    this.getCortes();
  }

  public getCortes(): void {
    this.isLoadCortes = true;
    this.requisicionPagoService.getCortes().subscribe({
      next: (response) => {
        const data = Array.isArray(response?.data?.data)
          ? response.data.data
          : Array.isArray(response?.data)
            ? response.data
            : Array.isArray(response)
              ? response
              : [];
        this.cortesOriginales = data;
        this.aplicarFiltroEmpresa();
        this.isLoadCortes = false;
      },
      error: (error) => {
        console.error('Error al obtener cortes:', error);
        const mensaje =
          error?.error?.message ||
          error?.message ||
          'No se pudieron cargar las requisiciones de pago.';
        this.alertasService.mostrarAlerta('Error', mensaje, 'error', 'danger');
        this.isLoadCortes = false;
      }
    });
  }

  public aplicarFiltroEmpresa(): void {
    if (!this.filtroEmpresa) {
      this.cortesGuardados = [...this.cortesOriginales];
      return;
    }

    const filtroNormalizado = String(this.filtroEmpresa).trim().toLowerCase();
    this.cortesGuardados = this.cortesOriginales.filter(
      (corte) => String(corte.empresa ?? '').trim().toLowerCase() === filtroNormalizado
    );
  }

  public recargarCortes(): void {
    this.getCortes();
  }

  public tienePermiso(permiso: string = ''): boolean {
    if (!permiso) return true;
    return this.permisosService.tienePermiso(permiso);
  }

  public abrirNuevaRequisicion(): void {
    this.vista = 'nuevo';
    this.empresaSeleccionada = '';
    this.datosIniciales = [];
    this.seleccionados = [];
  }

  public onEmpresaCambio(empresa: string | number): void {
    this.empresaSeleccionada = empresa;
    if (!empresa) {
      this.datosIniciales = [];
      this.seleccionados = [];
      return;
    }
    this.getSeguimiento(empresa);
  }

  public volverAlListado(): void {
    this.vista = 'listado';
    this.corteSeleccionado = null;
    this.detalleCorte = [];
  }

  public verDetalleCorte(corte: RequisicionPagoCorte): void {
    this.corteSeleccionado = corte;
    this.detalleCorte = corte.pagos ?? corte.detalles ?? [];
    this.vista = 'detalle';
    this.getDetalleCorte(corte.id);
  }

  public getDetalleCorte(corteId: number): void {
    this.isLoadDetalle = true;
    this.requisicionPagoService.getById(corteId).subscribe({
      next: (response) => {
        const data = response?.data ?? response;

        if (Array.isArray(data?.data)) {
          this.detalleCorte = data.data;
        } else if (Array.isArray(data)) {
          this.detalleCorte = data;
        } else if (data && typeof data === 'object') {
          if (this.corteSeleccionado) {
            this.corteSeleccionado = { ...this.corteSeleccionado, ...data };
          }
          this.detalleCorte = data.partidas ?? data.pagos ?? data.detalles ?? [];
        } else {
          this.detalleCorte = [];
        }

        this.isLoadDetalle = false;
      },
      error: (error) => {
        console.error('Error al obtener detalle del corte:', error);
        const mensaje =
          error?.error?.message ||
          error?.message ||
          'No se pudo cargar el detalle de la requisición de pago.';
        this.alertasService.mostrarAlerta('Error', mensaje, 'error', 'danger');
        this.isLoadDetalle = false;
      }
    });
  }

  public get tituloVista(): string {
    if (this.vista === 'nuevo') {
      return 'Nueva requisición de pago';
    }
    if (this.vista === 'detalle') {
      return this.corteSeleccionado?.folio_corte
        ? `Detalle de requisición - ${this.corteSeleccionado.folio_corte}`
        : 'Detalle de requisición de pago';
    }
    return 'Requisiciones de pago';
  }

  public getSeguimiento(empresa?: string | number): void {
    this.isLoad = true;
    this.datosIniciales = [];
    this.requisicionPagoService.getAll(empresa).subscribe(
      (response) => {
        if (response) {
          this.datosIniciales = response.data?.data ?? response.data ?? [];
          console.log(response);
        } else {
          console.log(response?.message);
        }
        this.isLoad = false;
      },
      (error) => {
        console.error('Error fetching data:', error);
        this.isLoad = false;
      }
    );
  }

  public onSeleccionCambio(filasSeleccionadas: RequisicionPagoFila[]): void {
    this.seleccionados = filasSeleccionadas;
  }

  public onGuardarRequisicion(formValues: FormRequisicionPagoValue): void {
    if (this.seleccionados.length === 0) {
      this.alertasService.mostrarAlerta(
        'Sin partidas seleccionadas',
        'Debes seleccionar al menos una partida para guardar la requisición de pago.',
        'warning',
        'warning'
      );
      return;
    }

    const payload: CrearRequisicionPagoPayload = {
      empresa: formValues.empresa,
      fecha_programada_pago: formValues.fechaProgramadaPago,
      institucion_financiera_pago: (formValues.institucionFinanciera || '').trim(),
      cuenta_contable_pago: (formValues.cuentaContable || '').trim(),
      observaciones_tesoreria: (formValues.observacionesTesoreria || '').trim() || null,
      partidas: this.seleccionados.map((fila, index) => ({
        obligacion_id: fila.obligacion_id ?? fila.id ?? null,
        monto_a_pagar: Number(fila.valorFactura) || 0,
        prioridad_corte: index + 1,
        observaciones_pago: (fila.observaciones || '').trim() || null
      }))
    };

    this.guardando = true;
    this.requisicionPagoService.create(payload).subscribe({
      next: (response) => {
        this.guardando = false;
        this.alertasService.mostrarAlerta(
          'Éxito',
          response?.message || 'Requisición de pago guardada correctamente.',
          'success',
          'success'
        );
        this.volverAlListado();
        this.getCortes();
      },
      error: (error) => {
        this.guardando = false;
        console.error('Error al guardar requisición de pago:', error);
        const mensaje =
          error?.error?.message ||
          error?.message ||
          'Ocurrió un error al guardar la requisición de pago.';
        this.alertasService.mostrarAlerta('Error', mensaje, 'error', 'danger');
      }
    });
  }

  public onRechazarPago(evento: { fila: RequisicionPagoFila; observaciones: string }): void {
    // TODO: conectar con el endpoint de rechazo en RequisicionesPagosService
    console.log('Rechazar pago:', {
      id: evento.fila.id,
      observaciones: evento.observaciones
    });
  }

  public getEstatusBadgeClass(estatus: string): string {
    // const normalizado = (estatus || '').trim().toUpperCase();
    // switch (normalizado) {
    //   case 'PAGADO':
    //   case 'AUTORIZADO':
    //   case 'APROBADO':
    //   case 'FINALIZADO':
    //     return 'text-success bg-success-subtle';
    //   case 'PENDIENTE':
    //   case 'EN PROCESO':
    //   case 'PROGRAMADO':
    //     return 'text-warning bg-warning-subtle';
    //   case 'RECHAZADO':
    //   case 'CANCELADO':
    //     return 'text-danger bg-danger-subtle';
    //   default:

    // }
    return 'text-secondary bg-secondary-subtle';
  }

  public getEmpresas() {
    this.usuariosService.getEmpresas().subscribe(
      (response) => {
        if (response) {
          this.rawEmpresas = response.data;
          console.log(this.rawEmpresas);
          // this.isLoading = false;
        } else {
          this.alertasService.mostrarAlerta(
            "Error!",
            response.message,
            "error",
            "danger"
          );
          console.log(response.message);
        }
      },
      (error) => {
        this.alertasService.mostrarAlerta("Error!", error, "error", "danger");
        // console.error("Error fetching data:", error);
      }
    );
  }
}
