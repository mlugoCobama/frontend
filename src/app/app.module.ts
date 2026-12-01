import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

import { environment } from '../environments/environment';

//Material tables
import {MatTableModule} from '@angular/material/table';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatSortModule} from '@angular/material/sort';
import {MatFormFieldModule} from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';


// Swiper Slider
import { SlickCarouselModule } from 'ngx-slick-carousel';
// bootstrap component
import { TabsModule } from 'ngx-bootstrap/tabs';
import { TooltipModule } from 'ngx-bootstrap/tooltip';
import { AccordionModule } from 'ngx-bootstrap/accordion';
import { ToastrModule } from 'ngx-toastr';
import { ScrollToModule } from '@nicky-lenaers/ngx-scroll-to';

// Store
import { StoreModule } from '@ngrx/store';
import { StoreDevtoolsModule } from '@ngrx/store-devtools';
import { EffectsModule } from '@ngrx/effects';
// Page Route
import { ExtrapagesModule } from './extrapages/extrapages.module';
import { LayoutsModule } from './layouts/layouts.module';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { initFirebaseBackend } from './authUtils';
import { TranslateModule, TranslateLoader } from '@ngx-translate/core';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';

// Auth
import { HttpClientModule, HTTP_INTERCEPTORS, HttpClient } from '@angular/common/http';
import { ErrorInterceptor } from './core/helpers/error.interceptor';
import { JwtInterceptor } from './core/helpers/jwt.interceptor';
import { FakeBackendInterceptor } from './core/helpers/fake-backend';
import { rootReducer } from './store';
import { AuthenticationEffects } from './store/Authentication/authentication.effects';
import { AngularFireModule } from '@angular/fire/compat';
import { AngularFireAuthModule } from '@angular/fire/compat/auth';
if (environment.defaultauth === 'firebase') {
  initFirebaseBackend(environment.firebaseConfig);
} else {
  // tslint:disable-next-line: no-unused-expression
  FakeBackendInterceptor;
}

import { DataTablesModule } from "angular-datatables";

import { HighchartsChartModule } from 'highcharts-angular';
import { HasPermissionPipe } from './pipes/has-permission.pipe';

import { AuthfakeauthenticationService } from './core/services/authfake.service';
import { PermisosService } from './core/services/permisos.service';
import { firstValueFrom, of, timeout } from 'rxjs';
import { AuthenticationService } from './core/services/auth.service';
import { APP_INITIALIZER } from '@angular/core';


export function createTranslateLoader(http: HttpClient): any {
  return new TranslateHttpLoader(http, 'assets/i18n/', '.json');
}

export function inicializarAplicacion(
  authenticationService: AuthenticationService,
  authFakeService: AuthfakeauthenticationService,
  permisosService: PermisosService
) {
  return async () => {

    const estaAutenticado = (): boolean =>
      environment.defaultauth === 'firebase'
        ? !!authenticationService.currentUser()
        : !!authFakeService.currentUserValue;

    // Sin sesión: no hay nada que refrescar.
    if (!estaAutenticado()) {
      permisosService.limpiarPermisos();
      return;
    }

    // Con sesión: refrescar permisos desde el servidor.
    try {
      await firstValueFrom(
        permisosService.cargarPermisos().pipe(timeout(5000))
      );
    } catch (error) {
      // Si fue un 401, el ErrorInterceptor ya cerró la sesión: no hay nada más que hacer.
      if (!estaAutenticado()) {
        return;
      }

      // Error transitorio (red, 500, timeout, respuesta inválida):
      // se conservan los permisos guardados en localStorage.
      console.error('No se pudieron refrescar los permisos, se usan los guardados', error);
      permisosService.mapearPermisos();
    }
  };
}


@NgModule({
  declarations: [
    AppComponent,
    HasPermissionPipe,
  ],
  exports: [
    HasPermissionPipe
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    HttpClientModule,
    AngularFireModule.initializeApp(environment.firebaseConfig),
    AngularFireAuthModule,
    TranslateModule.forRoot({
      loader: {
        provide: TranslateLoader,
        useFactory: createTranslateLoader,
        deps: [HttpClient]
      }
    }),
    LayoutsModule,
    AppRoutingModule,
    ExtrapagesModule,
    AccordionModule.forRoot(),
    TabsModule.forRoot(),
    TooltipModule.forRoot(),
    ScrollToModule.forRoot(),
    SlickCarouselModule,
    ToastrModule.forRoot(),
    StoreModule.forRoot(rootReducer),
    StoreDevtoolsModule.instrument({
      maxAge: 25, // Retains last 25 states
      logOnly: environment.production, // Restrict extension to log-only mode
    }),
    EffectsModule.forRoot([
      AuthenticationEffects,
    ]),
    DataTablesModule,
    //Angular Material Tables
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSortModule,
    HighchartsChartModule
  ],
  bootstrap: [AppComponent],
  providers: [

    {
      /**
       * Si el usuario esta logueado y recrga la pagina refresca sus permisos
       */
      provide: APP_INITIALIZER,
      useFactory: inicializarAplicacion,
      deps: [
        AuthenticationService,
        AuthfakeauthenticationService,
        PermisosService
      ],
      multi: true
    },

    { provide: HTTP_INTERCEPTORS, useClass: JwtInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: FakeBackendInterceptor, multi: true },
  ],
})
export class AppModule { }
