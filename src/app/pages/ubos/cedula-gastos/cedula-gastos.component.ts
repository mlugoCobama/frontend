import { Component, OnInit } from '@angular/core';
import { BsModalService } from 'ngx-bootstrap/modal';
import { FuncionesTablas } from 'src/app/core/helpers/funciones-tablas';
import { PermisosService } from 'src/app/core/services/permisos.service';
import { CedulaOtrosResponse, ConceptoImpuestoRow, ConceptoOtroSimpleRow, ConceptoPlaneacionRow, GuardarCedulaOtrosPayload, UnidadOperativa } from 'src/app/core/models/ubos/cedula-otros';
import { CedulaGastosResponse, ConceptoGastoRow, GrupoGastoCedula, GuardarCedulaGastosPayload, GuardarConceptoGastoItem, SubtotalSeisColumnas } from 'src/app/core/models/ubos/cedula-gastos';
import { CedulaGastosService } from 'src/app/core/services/ubos/cedula-gastos.service';

@Component({
  selector: 'app-cedula-gastos',
  templateUrl: './cedula-gastos.component.html',
  styleUrl: './cedula-gastos.component.css'
})

export class CedulaGastosComponent implements OnInit{

  unidadesOperativas: UnidadOperativa[] = [];
  unidadSeleccionadaId: number = 1;
  anioSeleccionado: number = new Date().getFullYear();
  mesSeleccionado: number = 1;

  readonly meses = [
    { valor: 1, nombre: 'ENERO' },
    { valor: 2, nombre: 'FEBRERO' },
    { valor: 3, nombre: 'MARZO' },
    { valor: 4, nombre: 'ABRIL' },
    { valor: 5, nombre: 'MAYO' },
    { valor: 6, nombre: 'JUNIO' },
    { valor: 7, nombre: 'JULIO' },
    { valor: 8, nombre: 'AGOSTO' },
    { valor: 9, nombre: 'SEPTIEMBRE' },
    { valor: 10, nombre: 'OCTUBRE' },
    { valor: 11, nombre: 'NOVIEMBRE' },
    { valor: 12, nombre: 'DICIEMBRE' },
  ];

  cedula?: CedulaGastosResponse;
  cargando: boolean = false;
  guardando: boolean = false;
  hayCambiosSinGuardar: boolean = false;
  mensajeExito: string = '';
  mensajeError: string = '';

  constructor(private readonly gastosService: CedulaGastosService) {}

  ngOnInit(): void {
    this.cargarCatalogoPlantas();
  }

  cargarCatalogoPlantas(): void {
    this.gastosService.obtenerUnidadesOperativas(1).subscribe({
      next: (plantas) => {
        this.unidadesOperativas = plantas;
        if (plantas.length > 0 && !this.unidadSeleccionadaId) {
          this.unidadSeleccionadaId = plantas[0].id;
        }
        this.consultarCedula();
      },
      error: () => {
        // Fallback si aún no se carga el catálogo de plantas
        this.consultarCedula();
      },
    });
  }

  get nombreMesActual(): string {
    return (
      this.meses.find((m) => m.valor === Number(this.mesSeleccionado))?.nombre ??
      ''
    );
  }

  consultarCedula(): void {
    if (!this.unidadSeleccionadaId || !this.anioSeleccionado || !this.mesSeleccionado) {
      return;
    }

    this.cargando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.gastosService
      .obtenerCedulaGastos(
        Number(this.unidadSeleccionadaId),
        Number(this.anioSeleccionado),
        Number(this.mesSeleccionado)
      )
      .subscribe({
        next: (resp) => {
          this.cedula = resp;
          this.hayCambiosSinGuardar = false;
          this.cargando = false;
        },
        error: (err) => {
          this.cargando = false;
          this.mensajeError =
            err?.error?.message || 'Error al consultar la Cédula de Gastos.';
        },
      });
  }

  /**
   * Se dispara en cada cambio de celda (ngModelChange).
   * Recalcula en vivo exactamente con las fórmulas de la hoja C-Gastos del Excel:
   * 1. TOTAL fila = CONTABLE + AJUSTE_GASTOS - CONCILIABLE_UBO - PLANEACION_CONTRA + RT
   * 2. Subtotales de cada uno de los 10 grupos de Gastos Operativos
   * 3. Subtotales de Egresos EFE (RT) y Otros Ingresos EFE (RT)
   * 4. Gran Total Gastos UBO = Suma(Operativos) + Egresos EFE - Otros Ingresos EFE
   * 5. Subtotales y Total de Gastos Después de UBO
   * 6. Cuadre Contable Superior (806 + 808 vs Cédula) y Cuadre RT
   */
  recalcularEnVivo(): void {
    if (!this.cedula) {
      return;
    }

    this.hayCambiosSinGuardar = true;

    // 1. Recalcular Grupos de Gastos Operativos (Rubros 18 al 27)
    let opContable = 0;
    let opAjuste = 0;
    let opConciliable = 0;
    let opPlanContra = 0;
    let opRt = 0;
    let opTotal = 0;

    for (const grupo of this.cedula.grupos_gastos_operativos) {
      this.recalcularGrupo(grupo, false);
      opContable += grupo.subtotal.contable;
      opAjuste += grupo.subtotal.ajuste_gastos;
      opConciliable += grupo.subtotal.conciliable_ubo;
      opPlanContra += grupo.subtotal.planeacion_contra;
      opRt += grupo.subtotal.rt;
      opTotal += grupo.subtotal.total;
    }

    // 2. Recalcular Egresos EFE (Rubro 28 - solo columna RT)
    this.recalcularGrupo(this.cedula.egresos_efe_rt, true);
    const totalEgresosEfe = this.cedula.egresos_efe_rt.subtotal.rt;

    // 3. Recalcular Otros Ingresos EFE (Rubro 29 - solo columna RT)
    this.recalcularGrupo(this.cedula.otros_ingresos_efe_rt, true);
    const totalIngresosEfe = this.cedula.otros_ingresos_efe_rt.subtotal.rt;

    // 4. Recalcular Renglón "TOTAL GASTOS" (Rubro 105)
    const totalColumnaRtCedula = this.redondear(
      opRt + totalEgresosEfe + totalIngresosEfe
    );
    const granTotalGastosUbo = this.redondear(
      opTotal + totalEgresosEfe - totalIngresosEfe
    );

    this.cedula.totales_gastos_ubo = {
      contable: this.redondear(opContable),
      ajuste_gastos: this.redondear(opAjuste),
      conciliable_ubo: this.redondear(opConciliable),
      planeacion_contra: this.redondear(opPlanContra),
      rt: totalColumnaRtCedula,
      total_ubo: granTotalGastosUbo,
    };

    // 5. Recalcular Gastos Después de UBO (Rubros 30 al 34)
    let postContable = 0;
    let postAjuste = 0;
    let postConciliable = 0;
    let postPlanContra = 0;
    let postRt = 0;
    let postTotal = 0;

    for (const grupoPost of this.cedula.gastos_despues_de_ubo.grupos) {
      this.recalcularGrupo(grupoPost, false);
      postContable += grupoPost.subtotal.contable;
      postAjuste += grupoPost.subtotal.ajuste_gastos;
      postConciliable += grupoPost.subtotal.conciliable_ubo;
      postPlanContra += grupoPost.subtotal.planeacion_contra;
      postRt += grupoPost.subtotal.rt;
      postTotal += grupoPost.subtotal.total;
    }

    this.cedula.gastos_despues_de_ubo.subtotal = {
      contable: this.redondear(postContable),
      ajuste_gastos: this.redondear(postAjuste),
      conciliable_ubo: this.redondear(postConciliable),
      planeacion_contra: this.redondear(postPlanContra),
      rt: this.redondear(postRt),
      total: this.redondear(postTotal),
    };

    // 6. Actualizar Cuadre Superior Contable (806 + 808) y Cuadre RT
    const cuadre = this.cedula.cuadre_contable_superior;
    const sumaContableSegunCedula = this.redondear(opContable + postContable);
    const difContable = this.redondear(
      cuadre.cuenta_806_gastos_oper +
        cuadre.cuenta_808_gastos_financ -
        sumaContableSegunCedula
    );

    const totalGastosRtEfe = Number(cuadre.total_gastos_rt_efe) || 0;
    const totalIngresosRtSigno = Number(cuadre.total_ingresos_rt_efe) || 0;
    const difRt = this.redondear(
      totalColumnaRtCedula - totalGastosRtEfe + totalIngresosRtSigno
    );

    this.cedula.cuadre_contable_superior = {
      ...cuadre,
      total_gastos_segun_cedula: sumaContableSegunCedula,
      diferencia_contable: difContable,
      estatus_contable: Math.abs(difContable) < 1.0 ? 'OK' : 'ERROR',
      total_columna_rt_cedula: totalColumnaRtCedula,
      total_gastos_rt_efe: totalGastosRtEfe,
      total_ingresos_rt_efe: totalIngresosRtSigno,
      diferencia_rt: difRt,
      estatus_rt: Math.abs(difRt) < 1.0 ? 'OK' : 'ERROR',
    };
  }

  private recalcularGrupo(grupo: GrupoGastoCedula, esSoloRt: boolean): void {
    const acc: SubtotalSeisColumnas = {
      contable: 0,
      ajuste_gastos: 0,
      conciliable_ubo: 0,
      planeacion_contra: 0,
      rt: 0,
      total: 0,
    };

    for (const c of grupo.conceptos) {
      c.contable = Number(c.contable) || 0;
      c.ajuste_gastos = Number(c.ajuste_gastos) || 0;
      c.conciliable_ubo = Number(c.conciliable_ubo) || 0;
      c.planeacion_contra = Number(c.planeacion_contra) || 0;
      c.rt = Number(c.rt) || 0;

      if (esSoloRt) {
        c.total = this.redondear(c.rt);
      } else {
        c.total = this.redondear(
          c.contable +
            c.ajuste_gastos -
            c.conciliable_ubo -
            c.planeacion_contra +
            c.rt
        );
      }

      acc.contable += c.contable;
      acc.ajuste_gastos += c.ajuste_gastos;
      acc.conciliable_ubo += c.conciliable_ubo;
      // Regla C-Gastos: CAS y CAE (0806-0009-0001-0001) no suma su Plan en Contra al subtotal/total de la columna
      if (!this.esCasYCae(c)) {
        acc.planeacion_contra += c.planeacion_contra;
      }
      acc.rt += c.rt;
      acc.total += c.total;
    }

    grupo.subtotal = {
      contable: this.redondear(acc.contable),
      ajuste_gastos: this.redondear(acc.ajuste_gastos),
      conciliable_ubo: this.redondear(acc.conciliable_ubo),
      planeacion_contra: this.redondear(acc.planeacion_contra),
      rt: this.redondear(acc.rt),
      total: this.redondear(acc.total),
    };
  }

  private esCasYCae(c: ConceptoGastoRow): boolean {
    return (
      c.codigo_cuenta === '0806-0009-0001-0001' || c.concepto_id === 161
    );
  }

  guardarCambios(): void {
    if (!this.cedula || this.guardando) {
      return;
    }

    this.guardando = true;
    this.mensajeExito = '';
    this.mensajeError = '';

    const items: GuardarConceptoGastoItem[] = [];

    // 1. Gastos Operativos (101..161)
    for (const grupo of this.cedula.grupos_gastos_operativos) {
      for (const c of grupo.conceptos) {
        items.push(this.mapearConceptoParaGuardar(c));
      }
    }

    // 2. Egresos EFE RT (201..217)
    for (const c of this.cedula.egresos_efe_rt.conceptos) {
      items.push(this.mapearConceptoParaGuardar(c));
    }

    // 3. Otros Ingresos EFE RT (251..256)
    for (const c of this.cedula.otros_ingresos_efe_rt.conceptos) {
      items.push(this.mapearConceptoParaGuardar(c));
    }

    // 4. Gastos Después de UBO (301..314)
    for (const grupoPost of this.cedula.gastos_despues_de_ubo.grupos) {
      for (const c of grupoPost.conceptos) {
        items.push(this.mapearConceptoParaGuardar(c));
      }
    }

    const payload: GuardarCedulaGastosPayload = {
      total_gastos_rt_efe:
        Number(this.cedula.cuadre_contable_superior.total_gastos_rt_efe) || 0,
      total_ingresos_rt_efe:
        Number(this.cedula.cuadre_contable_superior.total_ingresos_rt_efe) || 0,
      gastos: items,
    };

    this.gastosService
      .guardarCedulaGastos(this.cedula.periodo.id, payload)
      .subscribe({
        next: (resp) => {
          this.cedula = resp.cedula_gastos;
          this.hayCambiosSinGuardar = false;
          this.guardando = false;
          this.mensajeExito = resp.message;
        },
        error: (err) => {
          this.guardando = false;
          this.mensajeError =
            err?.error?.message || 'Error al guardar los ajustes de la Cédula de Gastos.';
        },
      });
  }

  private mapearConceptoParaGuardar(c: ConceptoGastoRow): GuardarConceptoGastoItem {
    return {
      concepto_id: c.concepto_id,
      contable: Number(c.contable) || 0,
      ajuste_gastos: Number(c.ajuste_gastos) || 0,
      conciliable_ubo: Number(c.conciliable_ubo) || 0,
      planeacion_contra: Number(c.planeacion_contra) || 0,
      rt: Number(c.rt) || 0,
    };
  }

  private redondear(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }

  trackByConceptoId(_index: number, item: ConceptoGastoRow): number {
    return item.concepto_id;
  }

  trackByGrupoRubro(_index: number, grupo: GrupoGastoCedula): number {
    return grupo.rubro_ubo_id;
  }

}
