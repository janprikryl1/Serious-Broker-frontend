import axios from "axios";
import { backendUrl } from "../../env.ts";
import { routes } from "../constants";

/**
 * Centrální axios instance pro veškerou komunikaci s vlastním backendem.
 *
 * Nahrazuje opakovaný boilerplate, který byl dřív v každé service zvlášť:
 *   - skládání URL z `backendUrl`
 *   - `localStorage.getItem("token")` + ruční `Authorization` hlavička
 *   - `Content-Type: application/json`
 *
 * Cesty se předávají relativně, bez `backendUrl`:
 *   api.get<DashboardType>("dashboard/dashboard.php")
 *
 * Úvodní lomítko je jedno — axios `baseURL` a cestu spojuje přes combineURLs,
 * takže `"dashboard/x.php"` i `"/dashboard/x.php"` dají stejný výsledek.
 *
 * Pozor: instance je určená výhradně pro vlastní backend. Kdyby se někdy volalo
 * cizí API, použij na to čistý `axios`, ať tam neposíláš náš token.
 */
/*
 * Content-Type se ZÁMĚRNĚ nenastavuje jako default. Axios ho dopočítá sám podle
 * typu těla requestu:
 *   - objekt   -> application/json
 *   - FormData -> multipart/form-data VČETNĚ boundary
 *
 * Kdyby tu byl default "application/json", přebil by multipart u uploadů
 * (adminCryptocurrencyService, imageService) a server by dostal JSON hlavičku
 * k multipart tělu. Navíc je to takhle korektnější než původní kód, který
 * multipart hlavičku psal ručně bez boundary.
 */
export const api = axios.create({
  baseURL: backendUrl,
});

// Token se připojuje až v momentě odeslání requestu, ne při vytvoření instance —
// jinak by se po přihlášení používal zastaralý (resp. žádný) token až do reloadu.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const AUTH_CHECK_PATH = "user/is_authenticated.php";

/** One check at a time: a page fires several requests at once and they all may get 401. */
let authCheck: Promise<boolean> | null = null;

const isTokenStillValid = (): Promise<boolean> => {
  authCheck ??= api.get(AUTH_CHECK_PATH)
    .then(() => true)
    .catch((error) => error.response?.status !== 401)
    .finally(() => { authCheck = null; });
  return authCheck;
};

/*
 * A 401 does not always mean an invalid token: some endpoints answer 401 to a
 * user without the right role (editor, admin). So the token is asked about once
 * more and only a token that is really invalid logs the user out. After a full
 * reload of the sign-in page the user state and the query cache start empty.
 */
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const isAuthCheck = error.config?.url?.endsWith(AUTH_CHECK_PATH);
    if (error.response?.status === 401 && !isAuthCheck && localStorage.getItem("token")) {
      if (!(await isTokenStillValid())) {
        localStorage.removeItem("token");
        if (window.location.pathname !== routes.signIn) window.location.assign(routes.signIn);
      }
    }
    return Promise.reject(error);
  },
);
