import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  QueryList,
  ViewChildren,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import * as QRCode from 'qrcode';
import { AdminTwoFactorService } from 'src/app/core/services/admin-two-factor.service';

export interface Usuario2FA {
  id: number;
  nombre: string;
  correo: string;
  tiene_2fa: boolean;
}

@Component({
  selector: 'app-modal-asignar',
  templateUrl: './modal-asignar.component.html',
  styleUrl: './modal-asignar.component.css',
})
export class ModalAsignarComponent implements OnInit, OnDestroy {
  @Input() usuario!: Usuario2FA;
  @Output() actualizado = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  @ViewChildren('otpInput') otpInputs!: QueryList<ElementRef<HTMLInputElement>>;

  qrDataUrl: string | null = null;
  manualSecret: string | null = null;
  mostrarClaveManual = false;
  claveCopiada = false;

  cargando = false;
  reiniciando = false;
  confirmandoReinicio = false;
  completado = false;

  errorMsg: string | null = null;
  infoMsg: string | null = null;

  formCodigo!: FormGroup;
  otpDigits: string[] = ['', '', '', '', '', ''];
  readonly otpIndices = [0, 1, 2, 3, 4, 5];

  private copyTimeout?: ReturnType<typeof setTimeout>;

  constructor(
    private fb: FormBuilder,
    private twoFactorService: AdminTwoFactorService
  ) { }

  ngOnInit(): void {
    this.formCodigo = this.fb.group({
      code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    });
  }

  ngOnDestroy(): void {
    this.limpiarSensibles();
    if (this.copyTimeout) {
      clearTimeout(this.copyTimeout);
    }
  }

  get pasoActual(): 1 | 2 | 3 {
    if (this.completado) return 3;
    return this.qrDataUrl ? 2 : 1;
  }

  get usuarioValido(): boolean {
    return Boolean(this.usuario && this.usuario.id > 0);
  }

  get etiquetaUsuario(): string {
    if (!this.usuario) return '';
    return this.usuario.nombre || this.usuario.correo || `Usuario #${this.usuario.id}`;
  }

  get mostrarCorreoSecundario(): boolean {
    return Boolean(
      this.usuario?.correo &&
      this.usuario?.nombre &&
      this.usuario.correo.trim().toLowerCase() !== this.usuario.nombre.trim().toLowerCase()
    );
  }

  iniciarConfiguracion(): void {
    if (!this.usuarioValido || this.cargando) return;

    this.cargando = true;
    this.errorMsg = null;
    this.infoMsg = null;
    this.confirmandoReinicio = false;

    const etiqueta = this.usuario.correo || this.usuario.nombre;

    this.twoFactorService.generarSecreto(this.usuario.id, etiqueta).subscribe({
      next: async (res) => {
        try {
          this.qrDataUrl = await QRCode.toDataURL(res.qr_url, {
            width: 220,
            margin: 2,
            errorCorrectionLevel: 'M',
          });
          this.manualSecret = this.extraerSecretoManual(res.qr_url);
          this.resetOtp();
          setTimeout(() => this.enfocarOtp(0), 60);
        } catch {
          this.errorMsg = res.message || 'No se pudo renderizar el código QR.';
        } finally {
          this.cargando = false;
        }
      },
      error: (err) => {
        this.cargando = false;
        this.errorMsg = this.obtenerMensajeError(err, 'Error al generar el secreto 2FA.');
        this.usuario.tiene_2fa = true;
      },
    });
  }

  confirmarCodigo(): void {
    if (this.formCodigo.invalid || !this.usuarioValido || this.cargando) return;

    this.cargando = true;
    this.errorMsg = null;

    const code = this.formCodigo.get('code')?.value;

    this.twoFactorService.confirmarActivacion(this.usuario.id, code).subscribe({
      next: () => {
        this.cargando = false;
        this.limpiarSensibles();
        this.resetOtp();
        this.usuario.tiene_2fa = true;
        this.completado = true;
        this.actualizado.emit();
      },
      error: (err) => {
        this.cargando = false;
        this.errorMsg = this.obtenerMensajeError(err, 'Código inválido o expirado. Verifica e intenta de nuevo.');
        this.resetOtp();
        setTimeout(() => this.enfocarOtp(0), 30);
      },
    });
  }

  solicitarConfirmacionReinicio(): void {
    this.errorMsg = null;
    this.infoMsg = null;
    this.confirmandoReinicio = true;
  }

  cancelarConfirmacionReinicio(): void {
    this.confirmandoReinicio = false;
  }

  reiniciarCodigo(): void {
    if (!this.usuarioValido || this.reiniciando) return;

    this.reiniciando = true;
    this.errorMsg = null;
    this.infoMsg = null;

    this.twoFactorService.reiniciarUsuario(this.usuario.id).subscribe({
      next: () => {
        this.reiniciando = false;
        this.confirmandoReinicio = false;
        this.limpiarSensibles();
        this.resetOtp();
        this.usuario.tiene_2fa = false;
        this.infoMsg = 'Configuración 2FA reiniciada. Ahora puedes generar un nuevo código QR.';
        this.actualizado.emit();
      },
      error: (err) => {
        this.reiniciando = false;
        this.confirmandoReinicio = false;
        this.errorMsg = this.obtenerMensajeError(err, 'No se pudo reiniciar la configuración 2FA.');
      },
    });
  }

  onOtpInput(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = (input.value || '').replace(/\D/g, '');

    if (this.errorMsg) {
      this.errorMsg = null;
    }

    if (!digits) {
      this.otpDigits[index] = '';
      input.value = '';
      this.sincronizarCodigo();
      return;
    }

    // Si el usuario pegó o autocompletó varios dígitos en un solo input
    if (digits.length > 1) {
      this.llenarDesdeCadena(digits, index);
      return;
    }

    this.otpDigits[index] = digits[0];
    input.value = digits[0];
    this.sincronizarCodigo();

    if (index < 5) {
      this.enfocarOtp(index + 1);
    }
  }

  onOtpKeydown(index: number, event: KeyboardEvent): void {
    if (event.key === 'Backspace') {
      if (this.otpDigits[index]) {
        this.otpDigits[index] = '';
        this.sincronizarInputsDom();
        this.sincronizarCodigo();
      } else if (index > 0) {
        this.otpDigits[index - 1] = '';
        this.sincronizarInputsDom();
        this.sincronizarCodigo();
        this.enfocarOtp(index - 1);
      }
      event.preventDefault();
      return;
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      this.enfocarOtp(index - 1);
      return;
    }

    if (event.key === 'ArrowRight' && index < 5) {
      event.preventDefault();
      this.enfocarOtp(index + 1);
      return;
    }

    if (event.key === 'Enter' && this.formCodigo.valid) {
      event.preventDefault();
      this.confirmarCodigo();
    }
  }

  onOtpPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pasted = event.clipboardData?.getData('text') || '';
    const digits = pasted.replace(/\D/g, '').slice(0, 6);
    if (!digits) return;

    if (this.errorMsg) {
      this.errorMsg = null;
    }
    this.llenarDesdeCadena(digits, 0);
  }

  copiarClaveManual(): void {
    if (!this.manualSecret || !navigator.clipboard) return;
    navigator.clipboard.writeText(this.manualSecret).then(() => {
      this.claveCopiada = true;
      if (this.copyTimeout) clearTimeout(this.copyTimeout);
      this.copyTimeout = setTimeout(() => {
        this.claveCopiada = false;
      }, 2000);
    });
  }

  cancelar(): void {
    if (this.cargando || this.reiniciando) return;
    this.limpiarSensibles();
    this.errorMsg = null;
    this.infoMsg = null;
    this.confirmandoReinicio = false;
    this.resetOtp();
    this.cerrar.emit();
  }

  private llenarDesdeCadena(digits: string, startIndex: number): void {
    const chars = digits.split('');
    let lastFilled = startIndex;

    for (let i = 0; i < chars.length && startIndex + i < 6; i++) {
      const targetIdx = startIndex + i;
      this.otpDigits[targetIdx] = chars[i];
      lastFilled = targetIdx;
    }

    this.sincronizarInputsDom();
    this.sincronizarCodigo();

    const nextIdx = Math.min(lastFilled + 1, 5);
    this.enfocarOtp(nextIdx);
  }

  private sincronizarInputsDom(): void {
    const inputs = this.otpInputs?.toArray() || [];
    inputs.forEach((ref, idx) => {
      ref.nativeElement.value = this.otpDigits[idx] || '';
    });
  }

  private sincronizarCodigo(): void {
    const code = this.otpDigits.join('');
    const control = this.formCodigo.get('code');
    control?.setValue(code);
    control?.markAsDirty();
    if (code.length === 6) {
      control?.markAsTouched();
    }
  }

  private enfocarOtp(index: number): void {
    const inputs = this.otpInputs?.toArray();
    if (inputs && inputs[index]) {
      inputs[index].nativeElement.focus();
      inputs[index].nativeElement.select();
    }
  }

  private resetOtp(): void {
    this.otpDigits = ['', '', '', '', '', ''];
    this.formCodigo?.reset({ code: '' });
    this.sincronizarInputsDom();
  }

  private limpiarSensibles(): void {
    this.qrDataUrl = null;
    this.manualSecret = null;
    this.mostrarClaveManual = false;
    this.claveCopiada = false;
  }

  private extraerSecretoManual(qrUrl: string | undefined): string | null {
    if (!qrUrl) return null;
    try {
      const match = qrUrl.match(/[?&]secret=([^&]+)/i);
      return match ? decodeURIComponent(match[1]) : null;
    } catch {
      return null;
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
