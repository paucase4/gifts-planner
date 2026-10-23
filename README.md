# Gift Planner

Aplicació privada per Android i iOS per recordar dates importants i planificar regals. Fet amb React Native, Expo Router i TypeScript. Les dades remotes fan servir Firebase Authentication i Cloud Firestore.

## Estat

- Implementats: registre/inici de sessió per correu, calendari i properes dates, cerca i CRUD de persones i ocasions, idees de regal, filtres i canvis d'estat.
- Les dades viuen a `users/{uid}` a Firestore i les regles restringeixen cada compte al seu propi espai.
- Firebase JS SDK permet provar el projecte amb Expo Go. No s'ha fet encara una prova contra un projecte Firebase real ni en dispositius.
- Les migracions SQL de `supabase/migrations/` són restes de la implementació anterior i ja no s'utilitzen.
- El cofre opcional amb xifrat, fotos, recordatoris i àudio no estan implementats.

## Requisits

- Node.js 22.13 o posterior i npm.
- Expo Go per provar-ho ràpidament en un dispositiu; Android Studio per a un emulador Android.
- El simulador iOS local necessita macOS amb Xcode. A Windows pots provar-ho en un iPhone amb Expo Go.

## Configurar Firebase

1. Crea un projecte a [Firebase Console](https://console.firebase.google.com/) i registra-hi una aplicació web per obtenir la configuració del Firebase JS SDK. Aquests valors identifiquen el projecte; no hi posis credencials d'Admin SDK.
2. A Authentication, activa el proveïdor **Email/Password**.
3. Crea la base de dades **Cloud Firestore** en mode de producció.
4. Copia `.env.example` a `.env` i omple els sis valors amb la configuració de l'aplicació web.

   ```powershell
   Copy-Item .env.example .env
   ```

5. Desplega les regles i els índexs inclosos al projecte. Amb Firebase CLI:

   ```powershell
   npx firebase-tools login
   npx firebase-tools use --add
   npx firebase-tools deploy --only firestore:rules,firestore:indexes
   ```

   A `use --add`, selecciona el mateix projecte que has configurat a `.env`. Revisa `firestore.rules` abans de desplegar: només permet l'accés a l'usuari autenticat propietari de les dades.

6. Reinicia Metro després d'editar `.env` perquè Expo carregui la configuració.

No comparteixis cap contrasenya ni cap clau d'Admin SDK. `.env` és ignorat per Git.

## Desenvolupament

```powershell
npm install
npm start
```

Escaneja el QR amb Expo Go o selecciona un emulador Android. També pots executar `npm run android` o `npm run ios` en un entorn amb els simuladors corresponents.

## Verificacions locals

```powershell
npm run lint
npm run typecheck
npm run test:domain
npm run format:check
npx expo export --platform all --no-bytecode
```

El paràmetre `--no-bytecode` permet validar les exportacions en aquest Windows quan el binari local de Hermes està restringit. No és una configuració per als builds de distribució.

## Prova manual pendent

- Crear un compte, tancar sessió, reobrir l'app i comprovar que es restaura la sessió.
- Crear/editar/cercar/eliminar una persona i verificar que s'eliminen també ocasions i regals associats.
- Crear ocasions anuals i puntuals, navegar pel calendari i verificar el 29 de febrer.
- Crear, editar, eliminar i filtrar idees de regal; provar canvis d'estat i enllaços externs.
- Provar amb dos comptes i verificar que cada compte només veu les seves dades.
- Repetir els fluxos principals en Android i iOS.
