package app.meudiario.android;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;

/**
 * Entrega ao instalador do Android uma versão nova do aplicativo, que a sincronização baixou da nuvem e conferiu
 * (diario/.estado/versoes/<versão>.apk). Só esses arquivos, só para leitura, e só para quem recebeu a permissão.
 */
public class Arquivos extends ContentProvider {
    static final String AUTORIDADE = "app.meudiario.android.arquivos";

    static File arquivo(File casa, String nome) {
        if (nome == null || !nome.matches("\\d{1,4}\\.\\d{1,4}\\.\\d{1,4}\\.apk")) return null;
        File f = new File(casa, "diario/.estado/versoes/" + nome);
        return f.isFile() ? f : null;
    }

    private File daUri(Uri u) {
        return arquivo(getContext().getFilesDir(), u.getLastPathSegment());
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri u, String modo) throws FileNotFoundException {
        File f = daUri(u);
        if (f == null || !"r".equals(modo)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public String getType(Uri u) {
        return "application/vnd.android.package-archive";
    }

    @Override
    public Cursor query(Uri u, String[] c, String s, String[] a, String o) {
        File f = daUri(u);
        if (f == null) return null;
        MatrixCursor r = new MatrixCursor(new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        r.addRow(new Object[] {"MeuDiario-" + f.getName(), f.length()});
        return r;
    }

    @Override
    public Uri insert(Uri u, ContentValues v) {
        return null;
    }

    @Override
    public int delete(Uri u, String s, String[] a) {
        return 0;
    }

    @Override
    public int update(Uri u, ContentValues v, String s, String[] a) {
        return 0;
    }
}
