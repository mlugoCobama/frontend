import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  ViewChild,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import * as QRCode from 'qrcode';
import { AdminTwoFactorService } from 'src/app/core/services/admin-two-factor.service';

export interface UsuarioSetup2FA {
  id: number;
  nombre: string;
  correo: string;
  fieldAccess :string;
}

@Component({
  selector: 'app-modal-setup-2fa',
  templateUrl: './modal-setup-2fa.component.html',
  styleUrl: './modal-setup-2fa.component.css',
})
export class ModalSetup2faComponent implements OnInit, OnDestroy {
  @Input() usuario!: UsuarioSetup2FA;
  @Output() activado = new EventEmitter<void>();
  @Output() expirado = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  @ViewChild('codeInput') codeInput?: ElementRef<HTMLInputElement>;

  readonly duracionSegundos = 60;
  segundosRestantes = 60;

  qrDataUrl: string | null = null;
  cargandoQr = true;
  verificando = false;
  yaConfigurado = false;
  errorMsg: string | null = null;

  formCodigo!: FormGroup;

  private timerInterval?: ReturnType<typeof setInterval>;

  constructor(
    private fb: FormBuilder,
    private twoFactorService: AdminTwoFactorService
  ) {}

  ngOnInit(): void {
    this.formCodigo = this.fb.group({
      code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    });

    if (!this.usuario?.id) {
      this.cargandoQr = false;
      this.errorMsg = 'No se pudo identificar al usuario actual.';
      return;
    }

    this.iniciarTemporizador();
    this.generarQrUnico();
  }

  ngOnDestroy(): void {
    this.detenerTemporizador();
    this.qrDataUrl = null;
  }

  get porcentajeTiempo(): number {
    return Math.max(0, Math.round((this.segundosRestantes / this.duracionSegundos) * 100));
  }

  get colorTiempo(): string {
    if (this.segundosRestantes <= 10) return 'danger';
    if (this.segundosRestantes <= 20) return 'warning';
    return 'primary';
  }

  onCodeInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const limpio = (input.value || '').replace(/\D/g, '').slice(0, 6);

    if (input.value !== limpio) {
      input.value = limpio;
    }
    this.formCodigo.get('code')?.setValue(limpio, { emitEvent: false });

    if (this.errorMsg) {
      this.errorMsg = null;
    }
  }

  confirmarCodigo(): void {
    if (this.formCodigo.invalid || this.verificando || !this.usuario?.id || this.yaConfigurado) {
      return;
    }

    this.verificando = true;
    this.errorMsg = null;

    const code = this.formCodigo.get('code')?.value;

    this.twoFactorService.confirmarActivacion(this.usuario.id, code).subscribe({
      next: () => {
        this.verificando = false;
        this.detenerTemporizador();
        this.qrDataUrl = null;
        this.formCodigo.reset({ code: '' });
        this.activado.emit();
        this.cerrar.emit();
      },
      error: (err) => {
        this.verificando = false;
        this.errorMsg = this.obtenerMensajeError(err, 'Código inválido o expirado.');
        this.formCodigo.reset({ code: '' });
        setTimeout(() => this.codeInput?.nativeElement.focus(), 30);
      },
    });
  }

  cancelar(): void {
    if (this.verificando) return;
    this.detenerTemporizador();
    this.qrDataUrl = null;
    this.formCodigo?.reset({ code: '' });
    this.cerrar.emit();
  }

  private generarQrUnico(): void {
    this.cargandoQr = true;
    this.errorMsg = null;

    const etiqueta = this.usuario.correo || this.usuario.nombre;

    this.twoFactorService.generarSecreto(this.usuario.id, etiqueta, this.usuario.fieldAccess).subscribe({
      next: async (res) => {
        try {
          this.qrDataUrl = await QRCode.toDataURL(res.qr_url, {
            width: 190,
            margin: 2,
            errorCorrectionLevel: 'M',
          });
          setTimeout(() => this.codeInput?.nativeElement.focus(), 60);
        } catch {
          this.errorMsg = res.message || 'No se pudo generar el código QR.';
        } finally {
          this.cargandoQr = false;
        }
      },
      error: (err) => {
        this.cargandoQr = false;
        this.yaConfigurado = true;
        this.detenerTemporizador();
        this.errorMsg = this.obtenerMensajeError(
          err,
          'Ya cuentas con un autenticador configurado. Si perdiste acceso, solicita soporte.'
        );
      },
    });
  }

  private iniciarTemporizador(): void {
    this.segundosRestantes = this.duracionSegundos;
    this.detenerTemporizador();

    this.timerInterval = setInterval(() => {
      this.segundosRestantes--;

      if (this.segundosRestantes <= 0) {
        this.detenerTemporizador();
        this.qrDataUrl = null;
        this.formCodigo?.reset({ code: '' });
        this.expirado.emit();
        this.cerrar.emit();
      }
    }, 1000);
  }

  private detenerTemporizador(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = undefined;
    }
  }

  private obtenerMensajeError(err: any, fallback: string): string {
    if (typeof err?.error?.message === 'string' && err.error.message.trim()) {
      return err.error.message;
    }
    if (typeof err === 'string' && err.trim()) {
      return err;
    }
    return fallback;
  }
}
