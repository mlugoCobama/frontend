import { Component, OnInit } from "@angular/core";

import { AlertErrorService } from "src/app/core/services/alert-error.service";

import { ResponseEnergeticosGaseras } from "src/app/core/models/dashboard/energeticos-gaseras";
import { EnergeticosGaserasService } from "src/app/core/services/dashboard/energeticos-gaseras.service";
import { LocalStorageServiceService } from "src/app/core/services/local-storage-service.service";

import { DatePipe } from "@angular/common";
import dataMeses from "src/environments/meses.json";
import { trigger, transition, animate, style} from "@angular/animations";

@Component({
  selector: "app-energeticos",
  templateUrl: "./energeticos.component.html",
  styleUrls: ["./energeticos.component.css"],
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
export class EnergeticosComponent implements OnInit {
  public dataMesActual: any;

  public dataMesAnterior: any;

  public dataMesAnioAnterior: any;

  public dataTotalAnio: any;

  public dataTotalAnioAnt: any;

  public isLoad: boolean = true;
  public hasError: boolean = false;

  public meses = dataMeses;

  public actState: boolean = false;


  constructor(
    public alertService: AlertErrorService,
    public datepipe: DatePipe,
    private energerticosGaseras: EnergeticosGaserasService,
    private localStorage: LocalStorageServiceService
  ) {}

  ngOnInit(): void {
    this.getDataAnual();
  }

  public nombreMes: any;
  public anioActual: any;
  public fecha: any = new Date();
  public mesSeleccionado: string = '';
  public anioSeleccionado: string = '';
  public divisionSeleccionada: string = 'all';
  public anios: string[] = [];
  private anioSistema: number = new Date().getFullYear();
  private mesSistema: number = new Date().getMonth();

  // Recupera los datos en base a la fecha actual
  private getDataAnual() {
      this.anios = Array.from(
        { length: this.anioSistema - 2022 },
        (_, i) => String(2023 + i)
      );
      let mes = this.fecha.getMonth();
      let anio = this.datepipe.transform(this.fecha, "y");
      this.anioSeleccionado = anio;
      this.consultarDatos((mes + 1), anio, this.divisionSeleccionada);
  }

  public onChangeFiltro(select: string, value: string) {
    if (select === 'selectMes') {
      this.mesSeleccionado = value;
    } else {
      this.anioSeleccionado = value;
    }
  }

  public onChangeDivision(value: string) {
    this.divisionSeleccionada = value;
    this.filtrarPeriodo();
  }

  public filtrarMeses(mes: string): boolean {
    return Number(this.anioSeleccionado) === this.anioSistema && Number(mes) > this.mesSistema;
  }

  public filtrarPeriodo() {
    if (!this.mesSeleccionado || !this.anioSeleccionado) {
      return;
    }
    this.consultarDatos(Number(this.mesSeleccionado) + 1, this.anioSeleccionado, this.divisionSeleccionada);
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

  consultarDatos(mes, anio, division = "all"){
    this.isLoad = true;
    this.hasError = false;
    this.energerticosGaseras.getAnual(1, mes, anio, division).subscribe(
      (data: ResponseEnergeticosGaseras) => {
        if (data.success) {
          this.dataMesActual = data.data["mes"];
          this.dataMesAnterior = data.data["mesAnt"];
          this.dataMesAnioAnterior = data.data["anioAnt"];
          this.dataTotalAnio = data.data["totalAnio"];
          this.dataTotalAnioAnt = data.data["totalAnioAnt"];
          this.isLoad = false;
          this.localStorage.setItem("DataEnergeticos", data.data);

          const mes = this.dataMesActual.find((registro) => registro.id != "Total");
          const periodo =  mes.fecha.split("-")
          this.nombreMes = this.meses[periodo[1]-1]["nombre"];
          this.mesSeleccionado = periodo[1];
          this.anioActual = periodo[2];
          this.anioSeleccionado = periodo[2];
          this.alertService.alertError(data.message, data.success);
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
