export const environment = {
  production: true,
  defaultauth: 'fakebackend',
  firebaseConfig: {
    apiKey: '',
    authDomain: '',
    databaseURL: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: '',
    measurementId: ''
  },dataTables: {
    language: {
      url: '../assets/es-mx.json'
    },
    paging: false,
    scrollCollapse: true,
    scrollY: '200px'
  },
  apiArchivos: 'http://cobamaservices.homelinux.org/api/',
  apiUrl: 'http://192.168.22.226:8080/api/',
  urlApiCodigoPostal: 'https://apicodigospostales.com/v1/',
  withCredentials: true,
  apiBiometricosUrl: 'http://192.168.22.226:8083/api/',
  apiArchivos: 'http://cobamaservices.homelinux.org/api/',
};
