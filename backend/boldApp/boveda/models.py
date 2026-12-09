from django.db import models
from boldApp.core.models.mixins import UUIDPrimaryKeyModel


class Company(UUIDPrimaryKeyModel):
    name = models.CharField(max_length=140)
    normalized_name = models.CharField(max_length=420, unique=True)

    class Meta:
        ordering = ["name", "pk"]


class Credential(UUIDPrimaryKeyModel):
    class Kind(models.TextChoices):
        HOSTING = "hosting", "Hosting"
        DOMAIN = "domain", "Dominio"
        WORDPRESS = "wordpress", "WordPress"
        SHOPIFY = "shopify", "Shopify"
        WEBSITE = "website", "Sitio web"
        PLATFORM = "platform", "Plataforma"
        OTHER = "other", "Otro servicio"

    company = models.ForeignKey(Company, on_delete=models.PROTECT)
    kind = models.CharField(max_length=20, choices=Kind.choices)
    label = models.CharField(max_length=120)
    encrypted_fields = models.BinaryField()
    revision = models.PositiveIntegerField(default=1)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["company__name", "label", "pk"]


class VaultGrant(models.Model):
    session = models.OneToOneField("boldApp_autenticacion.AuthSession", on_delete=models.CASCADE)
    assignment = models.ForeignKey("boldApp_core.PositionAssignment", on_delete=models.CASCADE)
    request_id = models.UUIDField(null=True, unique=True)
    approved_by = models.ForeignKey("boldApp_core.PositionAssignment", null=True, related_name="+", on_delete=models.CASCADE)
    digest = models.CharField(max_length=64, blank=True)
    expires_at = models.DateTimeField()
    companies = models.ManyToManyField(Company, related_name="vault_grants")
