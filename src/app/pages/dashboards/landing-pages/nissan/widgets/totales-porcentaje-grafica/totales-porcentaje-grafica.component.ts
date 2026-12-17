import { Component , Input, OnInit, AfterViewInit} from '@angular/core';
import { LocalStorageServiceService } from 'src/app/core/services/local-storage-service.service';
import { formatNumber } from '@angular/common';

/**
 * Componente que genera una gráfica de "Pastel (Donut)" para mostrar porcentajes 
 * por un conjunto de conceptos en base a un concepto clave
 * (componente no actualizable)
 * @component gráfica totales porcentajes dashboard
 */
@Component({
  selector: 'app-totales-porcentaje-grafica',
  templateUrl: './totales-porcentaje-grafica.component.html',
  styleUrl: './totales-porcentaje-grafica.component.css'
})

export class TotalesPorcentajeGraficaComponent implements AfterViewInit{

  @Input() concepto: string;
  @Input() tipo:any;
  @Input() dataMes:any;
 @Input() dataMesAnterior:any;
// public dataEnergeticos: any;

public total: number = 0;
public total2: string = "0";
private labels: any;
private serie: any;
public title: any;

public totalMes: number = 0;
public totalMesAnt: number = 0;
public diferencia: number = 0;
public porcentaje: number | null = null;
public icon: string = 'bx bx-pie-chart-alt-2';

public conceptos: any = [];
public simbolo:  any = [];

public chart:any;
public options = {
  series: [44, 55, 13, 43, 22],
    chart: {
      type: "donut"
    },
    plotOptions: {
      pie: {
        donut: {
          labels: {
            show: true,
            name: {
              fontWeight: 600,
              fontSize: '22px',
            },
            value: {
              fontSize: '16px',
              formatter: function (val) {
                return Number(val).toLocaleString()
              }
            },
            total: {
              show: true,
              label: 'Total',
              fontWeight: 550,
              formatter: function (w) {
                return w.globals.seriesTotals.reduce((a, b) => {
                  return a + b
                }, 0).toLocaleString();
              }
            }
          }
        },      
      }
    },
    labels: ["Team A", "Team B", "Team C", "Team D", "Team E"],
    legend: {
    },
    tooltip: {
      y: {
        formatter:  function(value){
          return value.toLocaleString('en-US');
        }
      }
    },
    responsive: [
       {
         breakpoint: 1500,
         options: {
           chart: {
           },
           legend: {
            show: false,
             position: "bottom"
           }
         }
       }
    ]
  };

  constructor(
    private localStorage: LocalStorageServiceService,
  ) {}

  ngAfterViewInit(): void {
    this.setTitle();
    
    this.inicializarGrfica();
    this.getDiferencias();
  }


  private inicializarGrfica(){
    // this.dataEnergeticos = this.localStorage.getItem('DataEnergeticos');
    if(this.dataMes.length > 1){
    this.options.labels = this.getLabelsConceptos();
    this.options.series = this.getSeriesConceptos();
    
    }else{
      this.options.series = [100];
      this.options.labels = ['Sin datos'];
    }
      this.chart = new ApexCharts(document.querySelector(`#chart_${this.concepto}`), this.options);
      this.chart.render();
    }

    private valueNegative( value: number ) {
      if (value < 0) {
        return value * -1;
      } else {
        return value;
      }
    }

    public getTotalesSeries(){
      let totales:any = [];
      let serie:any = [];
      let filaTotales = this.dataMes.find((registro) => registro.estacion === "Total");
      this.conceptos.forEach( concepto => {
        const value = Number(filaTotales[concepto]);
        totales.push(value);
      });
      let totalConceptos =  totales.reduce((a, b) => { return a + b }, 0)
      totales.forEach(totalConcepto => {
        const element = this.valueNegative(Number(formatNumber((totalConcepto / totalConceptos) * 100, 'en-US', '1.0-2')))
        serie.push(element);
      });
      this.serie = serie;
      this.labels = this.conceptos;
      // console.log(serie);
    }

    public getSumaConcepto(){
      let totales = this.getData().map((item) => item.value);
      let totalConceptos =  totales.reduce((a, b) => { return a + b }, 0);
      return totalConceptos;
    }

    public getSeriesConceptos(){
      let serie = [];
      const data =  this.getData();
      const total =  this.getSumaConcepto();

      data.forEach(totalConcepto => {
        const element =this.valueNegative(Number(totalConcepto.value))
        serie.push(element);
      });
      return serie;
    }

    public getLabelsConceptos(){
      let labels = this.getData().map((item) => item.key.replace(/_/g, " ").toUpperCase())
      return labels;
    }

    getData(){
      let totales:any = [];
      let filaTotales = this.dataMes.find((registro) => registro.estacion === "Total");
      this.conceptos.forEach( concepto => {
        const key = concepto;
        const value = Number(filaTotales[concepto]);
        totales.push({key, value});
      });
      return totales;
    }

    getDiferencias(){
      let totales:any = [];
      let totalesMA:any = [];
      let filaTotales = this.dataMes.find((registro) => registro.estacion === "Total");
      let filaTotalesMA = this.dataMesAnterior.find((registro) => registro.estacion === "Total");
      this.conceptos.forEach( concepto => {
        const value = Number(filaTotales[concepto]);
        const valueMA = Number(filaTotalesMA[concepto]);
        totales.push( value);
        totalesMA.push(valueMA);
      });

      this.totalMes = totales.reduce((a, b) => {return a + b}, 0);
      this.totalMesAnt = totalesMA.reduce((a, b) => {return a + b}, 0);
      this.diferencia = this.totalMes - this.totalMesAnt;
      this.porcentaje = this.totalMesAnt !== 0 && !isNaN(this.totalMesAnt) ? (this.diferencia / Math.abs(this.totalMesAnt)) * 100 : null;
    }

    private setTitle() {
      switch (this.concepto) {
          case 'ventas_postventa':
            this.title = 'Ventas de post venta';
            this.conceptos = ['ventas_servicio', 'refacciones_mostrador','refacciones_hyp','refacciones_servicio'];
            this.simbolo = "$";
            this.icon = 'bx bx-wrench';
            break;
          case 'inventarios':
            this.title = 'Inventarios';
            this.conceptos = ['inventario_nuevos', 'inventario_refacciones','inventario_seminuevos'];
            this.simbolo = "";
            this.icon = 'bx bx-package';
            break;
          case 'utilidad_area':
            this.title = 'Utilidad por área';
            this.conceptos = ['area_postventa', 'area_comercial'];
            this.simbolo = "$";
            this.icon = 'bx bx-trending-up';
            break;
          case 'personal':
            this.title = 'Personal';
            this.conceptos = ['personal_ventas', 'personal_usados', 'personal_refacciones', 'personal_servicios', 'personal_admin', 'personal_apvs'];
            this.simbolo = "";
            this.icon = 'bx bx-group';
            break;
        default:
          break;
      }
    }
}
