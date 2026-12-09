import uuid
from decimal import Decimal
from django.core.validators import MinValueValidator, MaxValueValidator
from django.core.exceptions import ValidationError
from django.db import models


class Nivel(models.Model):
    nivel_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    numero = models.SmallIntegerField(unique=True)
    titulo = models.CharField(max_length=120)
    descripcion = models.TextField(blank=True)

    class Meta:
        ordering = ("numero",)

    def __str__(self):
        return f"Nivel {self.numero}: {self.titulo}"

# Ejercicios, todos los tipos


class Ejercicio(models.Model):
    class Tipo(models.TextChoices):
        SELECCION = "SELECCION", "Selección"
        TEXTO_ALTERNATIVO = "TEXTO_ALTERNATIVO", "Texto alternativo"
        ORAL = "ORAL", "Oral"
        SOPA_DE_LETRAS = "SOPA_DE_LETRAS", "Sopa de letras"
        UNIR_CON_LINEAS = "UNIR_CON_LINEAS", "Unir con líneas"
        BUSCAR_OBJETOS = "BUSCAR_OBJETOS", "Buscar objetos"

    ejercicio_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nivel = models.ForeignKey(Nivel, on_delete=models.CASCADE, related_name="ejercicios")
    tipo = models.CharField(max_length=30, choices=Tipo.choices)
    orden = models.SmallIntegerField()
    enunciado = models.TextField()
    frases_objetivo = models.JSONField(default=list, blank=True)
    recompensa_soles = models.PositiveIntegerField(default=10)
    instruccion = models.TextField(blank=True)
    obligatorio = models.BooleanField(default=True)
    contenido = models.JSONField(default=list)
    idioma = models.CharField(max_length=10, default="es")
    introduccion_titulo = models.CharField(max_length=150, blank=True)
    introduccion_contenido = models.TextField(blank=True)
    objetivo_aprendizaje = models.TextField(blank=True)
    introduccion_recurso_visual = models.CharField(max_length=500, blank=True)

    class Meta:
        ordering = ("orden",)
        constraints = [
            models.UniqueConstraint(fields=("nivel", "orden"), name="unique_ejercicio_nivel_orden"),
        ]

    def __str__(self):
        return f"{self.nivel} - {self.orden}"

    @property
    def texto_objetivo_oral(self):
        frases = self.frases_objetivo or [self.enunciado]
        return " ".join(frase.strip() for frase in frases if frase.strip())


class Opcion(models.Model):
    opcion_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ejercicio = models.ForeignKey(Ejercicio, on_delete=models.CASCADE, related_name="opciones")
    texto = models.TextField()
    es_correcta = models.BooleanField(default=False)
    explicacion_es = models.TextField(blank=True)

    def __str__(self):
        return self.texto[:80]

# Material de audio


class AudioMaterial(models.Model):
    audio_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ejercicio = models.ForeignKey(Ejercicio, on_delete=models.CASCADE, related_name="audios")
    ruta_recurso = models.CharField(max_length=255)
    formato = models.CharField(max_length=20)
    duracion_segundos = models.DecimalField(max_digits=7, decimal_places=2)
    idioma = models.CharField(max_length=10, default="es")

# EJERCICIO DE SOPA DE LETRAS ========================================


class SopaDeLetras(models.Model):
    sopa_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ejercicio = models.OneToOneField(Ejercicio, on_delete=models.CASCADE,
                                     related_name="sopa_letras")
    filas = models.PositiveSmallIntegerField()
    columnas = models.PositiveSmallIntegerField()
    matriz = models.JSONField(default=list)

    def clean(self):
        super().clean()

        if self.ejercicio_id and self.ejercicio.tipo != Ejercicio.Tipo.SOPA_DE_LETRAS:
            raise ValidationError("El tipo de ejercicio debe ser SOPA_DE_LETRAS.")

        if len(self.matriz) != self.filas:
            raise ValidationError("La cantidad de filas no coincide.")

        for fila in self.matriz:
            if not isinstance(fila, list) or len(fila) != self.columnas:
                raise ValidationError("La matriz tiene dimensiones incorrectas.")

    def __str__(self):
        return f"Sopa de letras: {self.ejercicio}"


class PalabraSopaDeLetras(models.Model):
    palabra_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sopa = models.ForeignKey(SopaDeLetras, on_delete=models.CASCADE,
                             related_name="palabras")
    palabra = models.CharField(max_length=40)
    traduccion = models.CharField(max_length=80,blank=True)
    pista = models.TextField(blank=True)
    recurso_visual = models.CharField(max_length=500)
    orden = models.PositiveSmallIntegerField()
    fila_inicio = models.PositiveSmallIntegerField()
    columna_inicio = models.PositiveSmallIntegerField()
    fila_fin = models.PositiveSmallIntegerField()
    columna_fin = models.PositiveSmallIntegerField()


    class Meta:
        ordering = ("orden",)
        constraints = [
            models.UniqueConstraint(
                fields=("sopa", "orden"),
                name="uq_palabra_sopa_orden"
            )
        ]

    def clean(self):
        super().clean()

        if not self.sopa_id:
            return
        if self.fila_inicio >= self.sopa.filas or self.fila_fin >= self.sopa.filas:
            raise ValidationError("Las coordenadas de fila están fuera de la matriz.")
        if self.columna_inicio >= self.sopa.columnas or self.columna_fin >= self.sopa.columnas:
            raise ValidationError("Las coordenadas de columna están fuera de la matriz.")
        delta_fila = abs(self.fila_fin - self.fila_inicio)
        delta_columna = abs(self.columna_fin - self.columna_inicio)

        if delta_fila != 0 and delta_columna != 0 and delta_fila != delta_columna:
            raise ValidationError("La palabra debe estar en línea recta.")

    def __str__(self):
        return self.palabra

# EJERCICIOS DE UNIR CON LÍNEAS ============================================


class UnirConLineas(models.Model):
    unir_id = models.UUIDField(primary_key=True, default=uuid.uuid4,
                               editable=False)
    ejercicio = models.OneToOneField(Ejercicio, on_delete=models.CASCADE,
                                     related_name="unir_lineas")
    mezclar_elementos = models.BooleanField(default=True)

    def __str__(self):
        return f"Unir con líneas: {self.ejercicio}"


class EnunciadoUnion(models.Model):
    enunciado_union_id = models.UUIDField(primary_key=True, default=uuid.uuid4,
                                          editable=False)
    ejercicio_union = models.ForeignKey(UnirConLineas, on_delete=models.CASCADE,
                                        related_name="enunciados")
    texto = models.TextField()
    audio = models.ForeignKey(AudioMaterial, on_delete=models.SET_NULL,
                              null=True,
                              blank=True,
                              related_name="enunciados_union")
    orden = models.PositiveSmallIntegerField()

    class Meta:
        ordering = ("orden",)
        constraints = [
            models.UniqueConstraint(
                fields=("ejercicio_union", "orden"),
                name="uq_enunciado_union_orden"
            )
        ]

    def clean(self):
        super().clean()

        if (
            self.audio_id
            and self.ejercicio_union_id
            and self.audio.ejercicio_id != self.ejercicio_union.ejercicio_id
        ):
            raise ValidationError("El audio pertenece a otro ejercicio.")

    def __str__(self):
        return self.texto[:80]


class ElementoUnion(models.Model):

    class Categoria(models.TextChoices):
        PERSONAJE = "PERSONAJE", "Personaje"
        OCUPACION = "OCUPACION", "Ocupación"
        LUGAR = "LUGAR", "Lugar"
        PAIS = "PAIS", "País"

    elemento_id = models.UUIDField(primary_key=True,
                                   default=uuid.uuid4,
                                   editable=False)

    ejercicio_union = models.ForeignKey(UnirConLineas, on_delete=models.CASCADE,
                                        related_name="elementos")
    categoria = models.CharField(max_length=15, choices=Categoria.choices)
    contenido = models.CharField(max_length=120)
    traduccion = models.CharField(max_length=120, blank=True)
    recurso_visual = models.CharField(max_length=500, blank=True)
    orden = models.PositiveSmallIntegerField()

    class Meta:
        ordering = ("categoria", "orden")
        constraints = [
            models.UniqueConstraint(
                fields=("ejercicio_union", "categoria", "orden"),
                name="uq_elemento_union_categoria_orden"
            )
        ]

    def __str__(self):
        return f"{self.categoria}: {self.contenido}"


class SolucionEnunciadoUnion(models.Model):
    solucion_id = models.UUIDField(primary_key=True,
                                   default=uuid.uuid4,
                                   editable=False)
    enunciado = models.OneToOneField(EnunciadoUnion,
                                     on_delete=models.CASCADE,
                                     related_name="solucion")
    personaje = models.OneToOneField(ElementoUnion,
                                     on_delete=models.CASCADE,
                                     related_name="solucion_como_personaje")
    ocupacion = models.OneToOneField(ElementoUnion,
                                     on_delete=models.CASCADE,
                                     null=True,
                                     blank=True,
                                     related_name="solucion_como_ocupacion")
    lugar = models.OneToOneField(ElementoUnion,
                                 on_delete=models.CASCADE,
                                 null=True,
                                 blank=True,
                                 related_name="solucion_como_lugar")
    pais = models.OneToOneField(ElementoUnion,
                                on_delete=models.CASCADE,
                                null=True,
                                blank=True,
                                related_name="solucion_como_pais")
    explicacion_es = models.TextField(blank=True)

    def clean(self):
        super().clean()

        if not self.enunciado_id:
            return

        has_occupation_and_place = bool(self.ocupacion_id and self.lugar_id)
        has_country = bool(self.pais_id)
        if not has_country and not has_occupation_and_place:
            raise ValidationError(
                "La solución debe incluir un país o bien ocupación y lugar."
            )

        elementos = [
            (self.personaje, ElementoUnion.Categoria.PERSONAJE),
            (self.ocupacion, ElementoUnion.Categoria.OCUPACION),
            (self.lugar, ElementoUnion.Categoria.LUGAR),
            (self.pais, ElementoUnion.Categoria.PAIS),
        ]

        for elemento, categoria in elementos:
            if elemento is None:
                continue
            if elemento.categoria != categoria:
                raise ValidationError(
                    f"El elemento debe pertenecer a la categoría {categoria}."
                )

            if (
                elemento.ejercicio_union_id
                != self.enunciado.ejercicio_union_id
            ):
                raise ValidationError(
                    "Los elementos deben pertenecer al mismo ejercicio."
                )

    def __str__(self):
        return self.enunciado.texto[:80]

# Ejercicios de búsqueda =========================================


class BusquedaObjetos(models.Model):
    busqueda_id = models.UUIDField(primary_key=True,
                                   default=uuid.uuid4,
                                   editable=False)
    ejercicio = models.OneToOneField(Ejercicio,
                                     on_delete=models.CASCADE,
                                     related_name="busqueda_objetos")
    escena_recurso = models.CharField(max_length=500)

    def clean(self):
        super().clean()

        if self.ejercicio_id and self.ejercicio.tipo != Ejercicio.Tipo.BUSCAR_OBJETOS:
            raise ValidationError("El ejercicio debe ser BUSCAR_OBJETOS.")

    def __str__(self):
        return f"Búsqueda de objetos: {self.ejercicio}"
# Por si no se entiende, la siguiente clase corresponde
# al objeto que se va a buscar en el juego de arriba


class ObjetoBuscable(models.Model):
    objeto_id = models.UUIDField(primary_key=True,
                                 default=uuid.uuid4,
                                 editable=False)
    busqueda = models.ForeignKey(BusquedaObjetos,
                                 on_delete=models.CASCADE,
                                 related_name="objetos")
    nombre = models.CharField(max_length=120)
    pista = models.TextField(blank=True)
    # Imagen que se muestra en la lista de objetos a encontrar en las
    recurso_visual = models.CharField(max_length=500, blank=True)
    # Coordenadas relativas al escenario, entre 0 y 1
    x = models.DecimalField(max_digits=6,
                            decimal_places=5,
                            validators=[MinValueValidator(Decimal("0")),
                                        MaxValueValidator(Decimal("1"))])
    y = models.DecimalField(max_digits=6,
                            decimal_places=5,
                            validators=[MinValueValidator(Decimal("0")),
                                        MaxValueValidator(Decimal("1"))])
    ancho = models.DecimalField(
        max_digits=6,
        decimal_places=5,
        validators=[MinValueValidator(Decimal("0.00001")), MaxValueValidator(Decimal("1"))]
    )
    alto = models.DecimalField(
        max_digits=6,
        decimal_places=5,
        validators=[MinValueValidator(Decimal("0.00001")),
                    MaxValueValidator(Decimal("1"))]
    )
    orden = models.PositiveSmallIntegerField()

    class Meta:
        ordering = ("orden",)
        constraints = [
            models.UniqueConstraint(
                fields=("busqueda", "orden"),
                name="uq_objeto_busqueda_orden"
            )
        ]

    def clean(self):
        super().clean()

        if self.x + self.ancho > Decimal("1"):
            raise ValidationError("El objeto excede el ancho de la escena.")

        if self.y + self.alto > Decimal("1"):
            raise ValidationError("El objeto excede el alto de la escena.")

    def __str__(self):
        return self.nombre


