import { Component, OnInit } from "@angular/core";

import { AlertErrorService } from "src/app/core/services/alert-error.service";
import { ResponseAgenciasNissan } from "src/app/core/models/dashboard/agencias-nissan";
// import { AgenciasService } from "src/app/core/services/dashboard/agencias.service";
import { AgenciasRenaultService } from "src/app/core/services/dashboard/agencias-renault.service";
import { ResponseEnergeticosGaseras } from "src/app/core/models/dashboard/energeticos-gaseras";
import { EnergeticosGasolinerasService } from "src/app/core/services/dashboard/energeticos-gasolineras.service";
import { LocalStorageServiceService } from "src/app/core/services/local-storage-service.service";

import { DatePipe } from "@angular/common";
import dataMeses from "src/environments/meses.json";
import { trigger, transition, animate, style} from "@angular/animations";



@Component({
  selector: 'app-renault',
  templateUrl: './renault.component.html',
  styleUrl: './renault.component.css',
    animations: [trigger('fadeSlideInOut', [
    transition(':enter', [
      style({ opacity: 0, transform: 'translateY(10px)' }),
      animate('500ms', style({ opacity: 1, transform: 'translateY(0)' })),
    ]),
    transition(':leave', [
      animate('500ms', style({ opacity: 0, transform: 'translateY(10px)' })),
    ]),
  ])],
})
export class RenaultComponent implements OnInit {
  public dataMesActual: any;

  public dataMesAnterior: any;

  public dataMesAnioAnterior: any;

  public dataAntInventario: any;

  public dataTotalAnio: any;

  public dataTotalAnioAnt: any;

  public isLoad: boolean = true;
  public hasError: boolean = false;

  public meses = dataMeses;

  public nombreMes: any;

  public anioActual: any;

  public fecha: any = new Date();
  public mesSeleccionado: string = '';
  public anioSeleccionado: string = '';
  public anios: string[] = [];
  public seccionActiva: 'all' | 'comercial' | 'postventa' | 'finanzas' | 'metas' = 'all';
  private anioSistema: number = new Date().getFullYear();
  private mesSistema: number = new Date().getMonth();

  constructor(
    public alertService: AlertErrorService,
    public datepipe: DatePipe,
    private agencias: AgenciasRenaultService,
    private localStorage: LocalStorageServiceService
  ) {}

  ngOnInit(): void {
    this.getDataAnual();
  }

  

  // Recupera los datos en base a la fecha actual
  private getDataAnual() {
      this.anios = Array.from(
        { length: this.anioSistema - 2022 },
        (_, i) => String(2023 + i)
      );
      let mes = this.fecha.getMonth();
      let anio = this.datepipe.transform(this.fecha, "y");
      this.anioSeleccionado = anio;
      this.consultarDatos((mes + 1), anio);
  }

  public setSeccion(seccion: 'all' | 'comercial' | 'postventa' | 'finanzas' | 'metas') {
    this.seccionActiva = seccion;
  }

  public mostrarSeccion(seccion: 'comercial' | 'postventa' | 'finanzas' | 'metas'): boolean {
    return this.seccionActiva === 'all' || this.seccionActiva === seccion;
  }

  public onChangeFiltro(select: string, value: string) {
    if (select === 'selectMes') {
      this.mesSeleccionado = value;
    } else {
      this.anioSeleccionado = value;
    }
  }

  public filtrarMeses(mes: string): boolean {
    return Number(this.anioSeleccionado) === this.anioSistema && Number(mes) > this.mesSistema;
  }

  public filtrarPeriodo() {
    if (!this.mesSeleccionado || !this.anioSeleccionado) {
      return;
    }
    this.consultarDatos(Number(this.mesSeleccionado) + 1, this.anioSeleccionado);
  }

  public reintentar() {
    this.isLoad = true;
    this.hasError = false;
    if (this.mesSeleccionado && this.anioSeleccionado) {
      this.filtrarPeriodo();
    } else {
      this.getDataAnual();
    }
  }

  consultarDatos(mes: any, anio: any){
    this.isLoad = true;
    this.hasError = false;
    this.agencias.getAnual(4, mes, anio ).subscribe(
      (data: ResponseAgenciasNissan) => {
        if (data.success) {
          this.dataMesActual = data.data["mes"];
          this.dataMesAnterior = data.data["mesAnt"];
          this.dataMesAnioAnterior = data.data["anioAnt"];
          this.dataTotalAnio = data.data["totalAnio"];
          this.dataTotalAnioAnt = data.data["totalAnioAnt"];
          this.dataAntInventario = data.data["antInventarios"];
          this.isLoad = false;
          this.localStorage.setItem("DataEnergeticos", data.data);
          this.alertService.alertError(data.message, data.success);
          const mes = this.dataMesActual.find((registro) => registro.id != "Total");
          const periodo =  mes.fecha.split("-")
          this.nombreMes = this.meses[periodo[1]-1]["nombre"];
          this.mesSeleccionado = periodo[1];
          this.anioActual = periodo[2];
          this.anioSeleccionado = periodo[2];
          
        } else {
          this.isLoad = false;
          this.hasError = true;
          this.alertService.alertError(data.message, data.success);
        }
      },
      (error) => {
        this.isLoad = false;
        this.hasError = true;
        this.alertService.alertError(error, false);
      }
    );
  }

}
